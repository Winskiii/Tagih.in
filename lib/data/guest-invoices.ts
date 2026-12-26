import 'server-only';

import crypto from 'node:crypto';
import { env, isSupabaseConfigured } from '@/lib/env';
import {
  createClient,
  createInvoice,
  getActiveContext,
} from '@/lib/data/repository';
import { isSafePublicToken } from '@/lib/security';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { calculateInvoiceTotals } from '@/lib/totals';
import type {
  BusinessSnapshot,
  ClientSnapshot,
  CurrencyCode,
  DiscountType,
  InvoiceWithRelations,
  Locale,
} from '@/lib/types';
import {
  guestInvoiceToInvoiceWithRelations,
  type GuestInvoiceInput,
  type GuestInvoiceRecord,
  type StoredGuestInvoiceItem,
  type StoredGuestInvoiceTax,
} from '@/lib/validation/guest-invoice';

export { guestInvoiceToInvoiceWithRelations, type GuestInvoiceRecord };

export type GuestPersistenceTarget = 'supabase' | 'memory';

export interface CreateGuestInvoiceResult {
  id: string;
  public_token: string;
  persisted: GuestPersistenceTarget;
  invoice: InvoiceWithRelations;
}

export interface GetGuestInvoiceResult {
  invoice: InvoiceWithRelations;
  isGuest: true;
  claimedInvoiceId: string | null;
}

export type ClaimGuestInvoiceResult =
  | {
      ok: true;
      status: 200;
      invoice_id: string;
      already_claimed: boolean;
    }
  | {
      ok: false;
      status: 401 | 404 | 409 | 500;
      error: string;
    };

const globalForGuest = globalThis as typeof globalThis & {
  __tagihinGuestInvoices?: Map<string, GuestInvoiceRecord>;
};

function getMemoryGuestStore(): Map<string, GuestInvoiceRecord> {
  if (!globalForGuest.__tagihinGuestInvoices) {
    globalForGuest.__tagihinGuestInvoices = new Map<string, GuestInvoiceRecord>();
  }
  return globalForGuest.__tagihinGuestInvoices;
}

function canUseSupabaseAdmin(): boolean {
  return Boolean(
    isSupabaseConfigured() &&
      env.NEXT_PUBLIC_SUPABASE_URL &&
      env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function generateGuestPublicToken(): string {
  return `guest_${crypto.randomBytes(24).toString('base64url')}`;
}

/**
 * One-way SHA-256 hash of creator IP so raw IP addresses are never stored
 * (UU PDP data-minimization compliant).
 */
export function hashCreatorIp(ip: string | null | undefined): string | null {
  const trimmed = (ip ?? '').trim();
  if (!trimmed) return null;
  const salt = env.SUPABASE_SERVICE_ROLE_KEY
    ? env.SUPABASE_SERVICE_ROLE_KEY.slice(0, 16)
    : 'tagihin-guest-ip-v1';
  return crypto.createHash('sha256').update(`${salt}:${trimmed}`).digest('hex');
}

function toNumber(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string' && val.trim() !== '') return Number(val);
  return 0;
}

function normalizeGuestRow(row: Record<string, unknown>): GuestInvoiceRecord {
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const rawTaxes = Array.isArray(row.taxes) ? row.taxes : [];

  const items: StoredGuestInvoiceItem[] = rawItems.map((it, idx) => {
    const obj = (it ?? {}) as Record<string, unknown>;
    return {
      id: typeof obj.id === 'string' ? obj.id : undefined,
      position:
        typeof obj.position === 'number' ? obj.position : idx,
      description: String(obj.description ?? ''),
      quantity: toNumber(obj.quantity),
      unit: typeof obj.unit === 'string' && obj.unit.trim() ? obj.unit : null,
      unit_price: toNumber(obj.unit_price),
      amount: toNumber(obj.amount),
    };
  });

  const taxes: StoredGuestInvoiceTax[] = rawTaxes.map((tx) => {
    const obj = (tx ?? {}) as Record<string, unknown>;
    return {
      id: typeof obj.id === 'string' ? obj.id : undefined,
      name: String(obj.name ?? ''),
      rate: toNumber(obj.rate),
      is_withholding: Boolean(obj.is_withholding),
      amount: toNumber(obj.amount),
    };
  });

  return {
    id: String(row.id),
    public_token: String(row.public_token),
    number: String(row.number),
    issue_date: String(row.issue_date).slice(0, 10),
    due_date: String(row.due_date).slice(0, 10),
    currency: String(row.currency ?? 'IDR').trim() as CurrencyCode,
    locale: (row.locale === 'id' ? 'id' : 'en') as Locale,
    discount_type: (row.discount_type ?? 'none') as DiscountType,
    discount_value: toNumber(row.discount_value),
    subtotal: toNumber(row.subtotal),
    discount_total: toNumber(row.discount_total),
    tax_total: toNumber(row.tax_total),
    total: toNumber(row.total),
    notes: (row.notes as string | null) ?? null,
    terms: (row.terms as string | null) ?? null,
    business_snapshot: row.business_snapshot as BusinessSnapshot,
    client_snapshot: row.client_snapshot as ClientSnapshot,
    items,
    taxes,
    age_confirmed: Boolean(row.age_confirmed ?? true),
    claimed_by_user_id: (row.claimed_by_user_id as string | null) ?? null,
    claimed_invoice_id: (row.claimed_invoice_id as string | null) ?? null,
    claimed_at: (row.claimed_at as string | null) ?? null,
    creator_ip_hash: (row.creator_ip_hash as string | null) ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

async function fetchRawGuestInvoiceByToken(
  token: string
): Promise<{ record: GuestInvoiceRecord; source: GuestPersistenceTarget } | null> {
  const cleanToken = token.trim();
  if (!isSafePublicToken(cleanToken)) return null;

  if (canUseSupabaseAdmin()) {
    try {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin
        .from('guest_invoices')
        .select('*')
        .eq('public_token', cleanToken)
        .maybeSingle();

      if (error) {
        console.warn(
          '[guest-invoices] Failed to read guest invoice from Supabase; checking in-memory fallback:',
          error.message
        );
      } else if (data) {
        return {
          record: normalizeGuestRow(data as Record<string, unknown>),
          source: 'supabase',
        };
      }
    } catch (err) {
      console.warn(
        '[guest-invoices] Unexpected Supabase read error; checking in-memory fallback:',
        err instanceof Error ? err.message : err
      );
    }
  }

  const mem = getMemoryGuestStore().get(cleanToken);
  if (mem) {
    return { record: mem, source: 'memory' };
  }

  return null;
}

export async function createGuestInvoice(
  input: GuestInvoiceInput,
  options?: { creatorIp?: string | null }
): Promise<CreateGuestInvoiceResult> {
  const totals = calculateInvoiceTotals({
    items: input.items.map((it) => ({
      quantity: it.quantity,
      unit_price: it.unit_price,
    })),
    discount_type: input.discount_type,
    discount_value: input.discount_value,
    taxes: input.taxes.map((tx) => ({
      rate: tx.rate,
      is_withholding: tx.is_withholding,
    })),
    amount_paid: 0,
  });

  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  const publicToken = generateGuestPublicToken();

  const businessSnapshot: BusinessSnapshot = {
    name: input.business.name,
    legal_name: input.business.legal_name ?? null,
    email: input.business.email ?? null,
    phone: input.business.phone ?? null,
    address: input.business.address ?? null,
    npwp: input.business.npwp ?? null,
    logo_path: null,
    bank: input.business.bank
      ? {
          bank_name: input.business.bank.bank_name,
          account_name: input.business.bank.account_name,
          account_number: input.business.bank.account_number,
        }
      : null,
  };

  const clientSnapshot: ClientSnapshot = {
    name: input.client.name,
    company: input.client.company ?? null,
    email: input.client.email ?? null,
    phone: input.client.phone ?? null,
    address: input.client.address ?? null,
    npwp: input.client.npwp ?? null,
  };

  const storedItems: StoredGuestInvoiceItem[] = input.items.map((it, idx) => ({
    id: crypto.randomUUID(),
    position: idx,
    description: it.description,
    quantity: it.quantity,
    unit: it.unit ?? null,
    unit_price: it.unit_price,
    amount: totals.item_amounts[idx] ?? 0,
  }));

  const storedTaxes: StoredGuestInvoiceTax[] = input.taxes.map((tx, idx) => ({
    id: crypto.randomUUID(),
    name: tx.name,
    rate: tx.rate,
    is_withholding: tx.is_withholding,
    amount: totals.tax_amounts[idx] ?? 0,
  }));

  const record: GuestInvoiceRecord = {
    id,
    public_token: publicToken,
    number: input.number,
    issue_date: input.issue_date,
    due_date: input.due_date,
    currency: input.currency,
    locale: input.locale,
    discount_type: input.discount_type,
    discount_value: input.discount_value,
    subtotal: totals.subtotal,
    discount_total: totals.discount_total,
    tax_total: totals.tax_total,
    total: totals.total,
    notes: input.notes ?? null,
    terms: input.terms ?? null,
    business_snapshot: businessSnapshot,
    client_snapshot: clientSnapshot,
    items: storedItems,
    taxes: storedTaxes,
    age_confirmed: true,
    claimed_by_user_id: null,
    claimed_invoice_id: null,
    claimed_at: null,
    creator_ip_hash: hashCreatorIp(options?.creatorIp),
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (canUseSupabaseAdmin()) {
    try {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin
        .from('guest_invoices')
        .insert({
          id: record.id,
          public_token: record.public_token,
          number: record.number,
          issue_date: record.issue_date,
          due_date: record.due_date,
          currency: record.currency,
          locale: record.locale,
          discount_type: record.discount_type,
          discount_value: record.discount_value,
          subtotal: record.subtotal,
          discount_total: record.discount_total,
          tax_total: record.tax_total,
          total: record.total,
          notes: record.notes,
          terms: record.terms,
          business_snapshot: record.business_snapshot,
          client_snapshot: record.client_snapshot,
          items: record.items,
          taxes: record.taxes,
          age_confirmed: record.age_confirmed,
          creator_ip_hash: record.creator_ip_hash,
        })
        .select('*')
        .single();

      if (!error && data) {
        const persistedRecord = normalizeGuestRow(
          data as Record<string, unknown>
        );
        return {
          id: persistedRecord.id,
          public_token: persistedRecord.public_token,
          persisted: 'supabase',
          invoice: guestInvoiceToInvoiceWithRelations(persistedRecord),
        };
      }

      console.warn(
        '[guest-invoices] Failed to insert guest invoice into Supabase; falling back to in-memory store:',
        error?.message ?? 'Unknown insert error'
      );
    } catch (err) {
      console.warn(
        '[guest-invoices] Unexpected Supabase insert error; falling back to in-memory store:',
        err instanceof Error ? err.message : err
      );
    }
  }

  getMemoryGuestStore().set(record.public_token, record);
  return {
    id: record.id,
    public_token: record.public_token,
    persisted: 'memory',
    invoice: guestInvoiceToInvoiceWithRelations(record),
  };
}

export async function getGuestInvoiceByToken(
  token: string
): Promise<GetGuestInvoiceResult | null> {
  const found = await fetchRawGuestInvoiceByToken(token);
  if (!found) return null;

  return {
    invoice: guestInvoiceToInvoiceWithRelations(found.record),
    isGuest: true,
    claimedInvoiceId: found.record.claimed_invoice_id,
  };
}

export async function claimGuestInvoiceForCurrentUser(
  publicToken: string
): Promise<ClaimGuestInvoiceResult> {
  const cleanToken = publicToken.trim();
  if (!isSafePublicToken(cleanToken)) {
    return {
      ok: false,
      status: 404,
      error: 'Guest invoice not found.',
    };
  }

  let ctx;
  try {
    ctx = await getActiveContext();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unauthorized';
    return {
      ok: false,
      status: msg === 'Unauthorized' ? 401 : 500,
      error: msg,
    };
  }

  const found = await fetchRawGuestInvoiceByToken(cleanToken);
  if (!found) {
    return {
      ok: false,
      status: 404,
      error: 'Guest invoice not found.',
    };
  }

  const { record, source } = found;

  if (record.claimed_by_user_id) {
    if (
      record.claimed_by_user_id === ctx.profile.id &&
      record.claimed_invoice_id
    ) {
      return {
        ok: true,
        status: 200,
        invoice_id: record.claimed_invoice_id,
        already_claimed: true,
      };
    }

    return {
      ok: false,
      status: 409,
      error: 'This guest invoice has already been claimed by another account.',
    };
  }

  const createdClient = await createClient({
    name: record.client_snapshot.name,
    company: record.client_snapshot.company ?? null,
    email: record.client_snapshot.email ?? null,
    phone: record.client_snapshot.phone ?? null,
    address: record.client_snapshot.address ?? null,
    npwp: record.client_snapshot.npwp ?? null,
    currency: record.currency,
    locale: record.locale,
  });

  const baseInvoicePayload = {
    client_id: createdClient.id,
    issue_date: record.issue_date,
    due_date: record.due_date,
    currency: record.currency,
    locale: record.locale,
    discount_type: record.discount_type,
    discount_value: record.discount_value,
    notes: record.notes,
    terms: record.terms,
    items: record.items.map((it) => ({
      description: it.description,
      quantity: it.quantity,
      unit: it.unit,
      unit_price: it.unit_price,
    })),
    taxes: record.taxes.map((tx) => ({
      tax_rate_id: null,
      name: tx.name,
      rate: tx.rate,
      is_withholding: tx.is_withholding,
    })),
  };

  let createdInvoice: InvoiceWithRelations;
  try {
    createdInvoice = await createInvoice({
      ...baseInvoicePayload,
      number: record.number,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const isDuplicateNumber =
      msg.includes('invoices_business_id_number_key') ||
      msg.toLowerCase().includes('duplicate key');
    if (!isDuplicateNumber) {
      throw err;
    }
    // Workspace already has an invoice with this number; fall back to sequential numbering.
    createdInvoice = await createInvoice({
      ...baseInvoicePayload,
      number: undefined,
    });
  }

  const claimedAt = new Date().toISOString();

  if (source === 'supabase' && canUseSupabaseAdmin()) {
    try {
      const admin = createSupabaseAdminClient();
      const { error: claimErr } = await admin
        .from('guest_invoices')
        .update({
          claimed_by_user_id: ctx.profile.id,
          claimed_invoice_id: createdInvoice.id,
          claimed_at: claimedAt,
        })
        .eq('id', record.id)
        .is('claimed_by_user_id', null);

      if (claimErr) {
        console.warn(
          '[guest-invoices] Failed to mark guest invoice as claimed in Supabase:',
          claimErr.message
        );
      }
    } catch (err) {
      console.warn(
        '[guest-invoices] Unexpected error marking guest invoice as claimed:',
        err instanceof Error ? err.message : err
      );
    }
  }

  const memStore = getMemoryGuestStore();
  const memRecord = memStore.get(cleanToken);
  if (memRecord) {
    memRecord.claimed_by_user_id = ctx.profile.id;
    memRecord.claimed_invoice_id = createdInvoice.id;
    memRecord.claimed_at = claimedAt;
    memRecord.updated_at = claimedAt;
  }

  return {
    ok: true,
    status: 200,
    invoice_id: createdInvoice.id,
    already_claimed: false,
  };
}
