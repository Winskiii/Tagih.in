import 'server-only';

import crypto from 'node:crypto';
import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isDemoMode } from '@/lib/env';
import {
  buildBusinessSnapshot,
  buildClientSnapshot,
  DEMO_SAMPLE_PUBLIC_TOKEN,
  mutateDemoStore,
  readDemoStore,
  type DemoDatabase,
} from '@/lib/demo-store';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  calculateInvoiceTotals,
  getTodayJakarta,
  isInvoiceOverdue,
} from '@/lib/totals';
import { getCurrencyExponent } from '@/lib/money';
import type {
  BankAccount,
  Business,
  Client,
  ClientWithTotals,
  CurrencyCode,
  DashboardSummary,
  DiscountType,
  DisplayInvoiceStatus,
  EmailLog,
  Invoice,
  InvoiceEvent,
  InvoiceEventType,
  InvoiceItem,
  InvoiceStatus,
  InvoiceTax,
  InvoiceWithRelations,
  Locale,
  MonthlyRevenuePoint,
  Payment,
  PaymentEvent,
  PaymentLink,
  PaymentMethod,
  PaymentProviderName,
  PaymentSource,
  Profile,
  TaxRate,
} from '@/lib/types';

// ---------------------------------------------------------------------------
// Exported Input & Context Types
// ---------------------------------------------------------------------------

export interface ActiveContext {
  profile: Profile;
  business: Business;
  bankAccounts: BankAccount[];
  taxRates: TaxRate[];
  isDemo: boolean;
}

export interface UpdateBusinessProfileInput {
  full_name?: string | null;
  locale?: Locale;
  name?: string;
  legal_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  province?: string | null;
  postal_code?: string | null;
  country?: string;
  npwp?: string | null;
  logo_path?: string | null;
  default_currency?: CurrencyCode;
  payment_terms_days?: number;
  invoice_prefix?: string;
  default_notes?: string | null;
  default_terms?: string | null;
  online_payments_enabled?: boolean;
}

export interface CompleteOnboardingInput {
  name?: string;
  business_name?: string;
  legal_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  province?: string | null;
  postal_code?: string | null;
  country?: string;
  npwp?: string | null;
  default_currency?: CurrencyCode;
  payment_terms_days?: number;
  invoice_prefix?: string;
  default_notes?: string | null;
  default_terms?: string | null;
  online_payments_enabled?: boolean;
  bank_name?: string | null;
  account_name?: string | null;
  account_number?: string | null;
  apply_default_ppn?: boolean;
  bank_account?: {
    bank_name: string;
    account_name: string;
    account_number: string;
  } | null;
}

export interface CreateBankAccountInput {
  bank_name: string;
  account_name: string;
  account_number: string;
  is_default?: boolean;
}

export interface CreateTaxRateInput {
  name: string;
  rate: number;
  is_withholding?: boolean;
  is_default?: boolean;
}

export interface CreateClientInput {
  name: string;
  company?: string | null;
  email?: string | null;
  cc_emails?: string[];
  phone?: string | null;
  address?: string | null;
  npwp?: string | null;
  currency?: CurrencyCode | null;
  locale?: Locale;
  notes?: string | null;
}

export type UpdateClientInput = Partial<CreateClientInput>;

export interface ListClientsFilter {
  search?: string;
  includeArchived?: boolean;
}

export interface InvoiceLineItemInput {
  description: string;
  quantity: number;
  unit?: string | null;
  unit_price: number; // integer minor units
}

export interface InvoiceTaxLineInput {
  tax_rate_id?: string | null;
  name: string;
  rate: number;
  is_withholding: boolean;
}

export interface CreateInvoiceInput {
  client_id: string;
  number?: string;
  issue_date: string;
  due_date: string;
  currency: CurrencyCode;
  locale?: Locale;
  discount_type?: DiscountType;
  discount_value?: number;
  items: InvoiceLineItemInput[];
  taxes?: InvoiceTaxLineInput[];
  notes?: string | null;
  terms?: string | null;
  bank_account_id?: string | null;
  send_immediately?: boolean;
}

export interface UpdateInvoiceInput {
  client_id?: string;
  number?: string;
  issue_date?: string;
  due_date?: string;
  currency?: CurrencyCode;
  locale?: Locale;
  discount_type?: DiscountType;
  discount_value?: number;
  items?: InvoiceLineItemInput[];
  taxes?: InvoiceTaxLineInput[];
  notes?: string | null;
  terms?: string | null;
  bank_account_id?: string | null;
}

export interface ListInvoicesFilter {
  status?: DisplayInvoiceStatus | 'all';
  clientId?: string;
  currency?: CurrencyCode;
  search?: string;
  limit?: number;
}

export interface MarkInvoiceSentOptions {
  isReminder?: boolean;
  emailLog?: {
    type: EmailLog['type'];
    to_email: string;
    cc_emails?: string[];
    subject: string;
    provider_message_id?: string | null;
    status?: EmailLog['status'];
    error?: string | null;
  };
}

export interface RecordPaymentInput {
  invoice_id: string;
  amount: number; // integer minor units
  method: PaymentMethod;
  paid_at?: string;
  reference?: string | null;
  notes?: string | null;
  source?: PaymentSource;
  payment_link_id?: string | null;
  provider_fee?: number | null;
}

export interface GetOrCreatePaymentLinkInput {
  invoice_id: string;
  provider: PaymentProviderName;
  createRemoteLink: (args: {
    invoice: InvoiceWithRelations;
    externalId: string;
    amount: number;
    currency: CurrencyCode;
  }) => Promise<{
    externalId: string;
    providerRef?: string | null;
    url: string;
    expiresAt: Date;
  }>;
}

export interface RecordWebhookEventInput {
  provider: PaymentProviderName;
  event_id: string;
  event_type: string;
  payload: Record<string, unknown>;
}

export interface ApplyOnlinePaymentInput {
  provider: PaymentProviderName;
  external_id: string;
  amount: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  reference?: string | null;
  paid_at?: string;
  webhook_event_id?: string;
}

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

const withRequestCache = <T extends (...args: never[]) => unknown>(fn: T): T =>
  typeof cache === 'function' ? cache(fn) : fn;

function normalizeNullableText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeCountryCode(value: string | null | undefined): string {
  const cleaned = (value ?? '').trim().toUpperCase();
  return cleaned.length === 2 ? cleaned : 'ID';
}

function normalizeInvoicePrefix(value: string | null | undefined): string {
  const cleaned = (value ?? '').trim().toUpperCase();
  return cleaned.length > 0 ? cleaned : 'INV';
}

function normalizeBusinessPatch(
  fields: Omit<UpdateBusinessProfileInput, 'full_name' | 'locale'>
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  if (fields.name !== undefined) {
    const trimmed = fields.name.trim();
    if (trimmed) patch.name = trimmed;
  }
  if (fields.legal_name !== undefined) {
    patch.legal_name = normalizeNullableText(fields.legal_name);
  }
  if (fields.email !== undefined) {
    patch.email = normalizeNullableText(fields.email);
  }
  if (fields.phone !== undefined) {
    patch.phone = normalizeNullableText(fields.phone);
  }
  if (fields.address_line1 !== undefined) {
    patch.address_line1 = normalizeNullableText(fields.address_line1);
  }
  if (fields.address_line2 !== undefined) {
    patch.address_line2 = normalizeNullableText(fields.address_line2);
  }
  if (fields.city !== undefined) {
    patch.city = normalizeNullableText(fields.city);
  }
  if (fields.province !== undefined) {
    patch.province = normalizeNullableText(fields.province);
  }
  if (fields.postal_code !== undefined) {
    patch.postal_code = normalizeNullableText(fields.postal_code);
  }
  if (fields.country !== undefined) {
    patch.country = normalizeCountryCode(fields.country);
  }
  if (fields.npwp !== undefined) {
    patch.npwp = normalizeNullableText(fields.npwp);
  }
  if (fields.logo_path !== undefined) {
    patch.logo_path = normalizeNullableText(fields.logo_path);
  }
  if (fields.default_currency !== undefined) {
    patch.default_currency = fields.default_currency;
  }
  if (fields.payment_terms_days !== undefined) {
    patch.payment_terms_days = fields.payment_terms_days;
  }
  if (fields.invoice_prefix !== undefined) {
    patch.invoice_prefix = normalizeInvoicePrefix(fields.invoice_prefix);
  }
  if (fields.default_notes !== undefined) {
    patch.default_notes = normalizeNullableText(fields.default_notes);
  }
  if (fields.default_terms !== undefined) {
    patch.default_terms = normalizeNullableText(fields.default_terms);
  }
  if (fields.online_payments_enabled !== undefined) {
    patch.online_payments_enabled = Boolean(fields.online_payments_enabled);
  }

  return patch;
}

const MONTH_SHORT_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function generatePublicToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getJakartaYearMonth(isoDateOrTimestamp: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDateOrTimestamp)) {
    return isoDateOrTimestamp.slice(0, 7);
  }
  const dt = new Date(isoDateOrTimestamp);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(dt);
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${year}-${month}`;
}

function getRecentJakartaMonths(months: number): Array<{ ym: string; month: string; label: string }> {
  const today = getTodayJakarta();
  const [year, month] = today.split('-').map(Number);
  const result: Array<{ ym: string; month: string; label: string }> = [];

  for (let i = months - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(year, month - 1 - i, 1));
    const yy = dt.getUTCFullYear();
    const mmIdx = dt.getUTCMonth();
    const mm = String(mmIdx + 1).padStart(2, '0');
    result.push({
      ym: `${yy}-${mm}`,
      month: `${yy}-${mm}-01`,
      label: MONTH_SHORT_LABELS[mmIdx],
    });
  }

  return result;
}

function toNumber(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string' && val.trim() !== '') return Number(val);
  return 0;
}

function normalizeInvoiceRow(row: Record<string, unknown>): Invoice {
  const status = row.status as InvoiceStatus;
  const dueDate = String(row.due_date).slice(0, 10);
  const total = toNumber(row.total);
  const amountPaid = toNumber(row.amount_paid);
  return {
    id: String(row.id),
    business_id: String(row.business_id),
    client_id: String(row.client_id),
    number: String(row.number),
    status,
    is_overdue: Boolean(row.is_overdue) || isInvoiceOverdue({ status, due_date: dueDate }),
    issue_date: String(row.issue_date).slice(0, 10),
    due_date: dueDate,
    currency: String(row.currency).trim() as CurrencyCode,
    locale: (row.locale === 'id' ? 'id' : 'en') as Locale,
    discount_type: (row.discount_type ?? 'none') as DiscountType,
    discount_value: toNumber(row.discount_value),
    subtotal: toNumber(row.subtotal),
    discount_total: toNumber(row.discount_total),
    tax_total: toNumber(row.tax_total),
    total,
    amount_paid: amountPaid,
    amount_due:
      row.amount_due !== undefined && row.amount_due !== null
        ? Math.max(0, toNumber(row.amount_due))
        : Math.max(0, total - amountPaid),
    notes: (row.notes as string | null) ?? null,
    terms: (row.terms as string | null) ?? null,
    bank_account_id: (row.bank_account_id as string | null) ?? null,
    public_token: String(row.public_token),
    client_snapshot: (row.client_snapshot as Invoice['client_snapshot']) ?? null,
    business_snapshot: (row.business_snapshot as Invoice['business_snapshot']) ?? null,
    sent_at: (row.sent_at as string | null) ?? null,
    viewed_at: (row.viewed_at as string | null) ?? null,
    paid_at: (row.paid_at as string | null) ?? null,
    voided_at: (row.voided_at as string | null) ?? null,
    void_reason: (row.void_reason as string | null) ?? null,
    last_reminded_at: (row.last_reminded_at as string | null) ?? null,
    pdf_path: (row.pdf_path as string | null) ?? null,
    pdf_generated_at: (row.pdf_generated_at as string | null) ?? null,
    created_by: (row.created_by as string | null) ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeItemRow(row: Record<string, unknown>): InvoiceItem {
  return {
    id: String(row.id),
    invoice_id: String(row.invoice_id),
    position: toNumber(row.position),
    description: String(row.description),
    quantity: toNumber(row.quantity),
    unit: (row.unit as string | null) ?? null,
    unit_price: toNumber(row.unit_price),
    amount: toNumber(row.amount),
  };
}

function normalizeTaxRow(row: Record<string, unknown>): InvoiceTax {
  return {
    id: String(row.id),
    invoice_id: String(row.invoice_id),
    tax_rate_id: (row.tax_rate_id as string | null) ?? null,
    name: String(row.name),
    rate: toNumber(row.rate),
    is_withholding: Boolean(row.is_withholding),
    amount: toNumber(row.amount),
  };
}

function normalizePaymentRow(row: Record<string, unknown>): Payment {
  return {
    id: String(row.id),
    business_id: String(row.business_id),
    invoice_id: String(row.invoice_id),
    payment_link_id: (row.payment_link_id as string | null) ?? null,
    amount: toNumber(row.amount),
    currency: String(row.currency).trim() as CurrencyCode,
    method: row.method as PaymentMethod,
    source: row.source as PaymentSource,
    paid_at: String(row.paid_at),
    reference: (row.reference as string | null) ?? null,
    notes: (row.notes as string | null) ?? null,
    provider_fee:
      row.provider_fee !== undefined && row.provider_fee !== null
        ? toNumber(row.provider_fee)
        : null,
    created_by: (row.created_by as string | null) ?? null,
    created_at: String(row.created_at),
  };
}

function normalizePaymentLinkRow(row: Record<string, unknown>): PaymentLink {
  return {
    id: String(row.id),
    invoice_id: String(row.invoice_id),
    provider: row.provider as PaymentProviderName,
    external_id: String(row.external_id),
    provider_ref: (row.provider_ref as string | null) ?? null,
    url: String(row.url),
    amount: toNumber(row.amount),
    currency: String(row.currency).trim() as CurrencyCode,
    status: row.status as PaymentLink['status'],
    expires_at: String(row.expires_at),
    created_at: String(row.created_at),
  };
}

function normalizeTaxRateRow(row: Record<string, unknown>): TaxRate {
  return {
    id: String(row.id),
    business_id: String(row.business_id),
    name: String(row.name),
    rate: toNumber(row.rate),
    is_withholding: Boolean(row.is_withholding),
    is_default: Boolean(row.is_default),
    archived_at: (row.archived_at as string | null) ?? null,
    created_at: String(row.created_at),
  };
}

function normalizeBusinessRow(row: Record<string, unknown>): Business {
  return {
    id: String(row.id),
    owner_id: String(row.owner_id),
    name: String(row.name),
    legal_name: (row.legal_name as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    address_line1: (row.address_line1 as string | null) ?? null,
    address_line2: (row.address_line2 as string | null) ?? null,
    city: (row.city as string | null) ?? null,
    province: (row.province as string | null) ?? null,
    postal_code: (row.postal_code as string | null) ?? null,
    country: String(row.country ?? 'ID').trim(),
    npwp: (row.npwp as string | null) ?? null,
    logo_path: (row.logo_path as string | null) ?? null,
    default_currency: String(row.default_currency ?? 'IDR').trim() as CurrencyCode,
    payment_terms_days: toNumber(row.payment_terms_days ?? 14),
    invoice_prefix: String(row.invoice_prefix ?? 'INV'),
    next_invoice_seq: toNumber(row.next_invoice_seq ?? 1),
    default_notes: (row.default_notes as string | null) ?? null,
    default_terms: (row.default_terms as string | null) ?? null,
    online_payments_enabled: Boolean(row.online_payments_enabled ?? true),
    onboarding_completed_at: (row.onboarding_completed_at as string | null) ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeClientRow(row: Record<string, unknown>): Client {
  return {
    id: String(row.id),
    business_id: String(row.business_id),
    name: String(row.name),
    company: (row.company as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    cc_emails: Array.isArray(row.cc_emails) ? (row.cc_emails as string[]) : [],
    phone: (row.phone as string | null) ?? null,
    address: (row.address as string | null) ?? null,
    npwp: (row.npwp as string | null) ?? null,
    currency: row.currency ? (String(row.currency).trim() as CurrencyCode) : null,
    locale: (row.locale === 'id' ? 'id' : 'en') as Locale,
    notes: (row.notes as string | null) ?? null,
    archived_at: (row.archived_at as string | null) ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function hydrateDemoInvoice(db: DemoDatabase, invoice: Invoice): InvoiceWithRelations {
  const client =
    db.clients.find((c) => c.id === invoice.client_id) ??
    ({
      id: invoice.client_id,
      business_id: db.business.id,
      name: invoice.client_snapshot?.name ?? 'Unknown Client',
      company: invoice.client_snapshot?.company ?? null,
      email: invoice.client_snapshot?.email ?? null,
      cc_emails: [],
      phone: invoice.client_snapshot?.phone ?? null,
      address: invoice.client_snapshot?.address ?? null,
      npwp: invoice.client_snapshot?.npwp ?? null,
      currency: invoice.currency,
      locale: invoice.locale,
      notes: null,
      archived_at: null,
      created_at: invoice.created_at,
      updated_at: invoice.updated_at,
    } satisfies Client);

  const bank_account =
    (invoice.bank_account_id
      ? db.bank_accounts.find((b) => b.id === invoice.bank_account_id)
      : db.bank_accounts.find((b) => b.is_default)) ?? null;

  const items = db.invoice_items
    .filter((it) => it.invoice_id === invoice.id)
    .sort((a, b) => a.position - b.position);

  const taxes = db.invoice_taxes.filter((tx) => tx.invoice_id === invoice.id);

  const payments = db.payments
    .filter((p) => p.invoice_id === invoice.id)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at));

  const payment_links = db.payment_links
    .filter((l) => l.invoice_id === invoice.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const events = db.invoice_events
    .filter((e) => e.invoice_id === invoice.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const is_overdue = isInvoiceOverdue({
    status: invoice.status,
    due_date: invoice.due_date,
  });

  return {
    ...invoice,
    is_overdue,
    client,
    business: db.business,
    bank_account,
    items,
    taxes,
    payments,
    payment_links,
    events,
  };
}

function recalcDemoInvoicePaymentState(db: DemoDatabase, invoiceId: string): Invoice | null {
  const invoice = db.invoices.find((inv) => inv.id === invoiceId);
  if (!invoice || invoice.status === 'void') {
    return invoice ?? null;
  }

  const paidPayments = db.payments
    .filter((p) => p.invoice_id === invoiceId)
    .sort((a, b) => a.paid_at.localeCompare(b.paid_at));

  const totalPaid = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const nowIso = new Date().toISOString();

  invoice.amount_paid = totalPaid;
  invoice.amount_due = Math.max(0, invoice.total - totalPaid);

  if (totalPaid >= invoice.total && invoice.total > 0) {
    invoice.status = 'paid';
    invoice.paid_at =
      invoice.paid_at ?? paidPayments[paidPayments.length - 1]?.paid_at ?? nowIso;
    invoice.is_overdue = false;
  } else if (totalPaid > 0) {
    invoice.status = 'partially_paid';
    invoice.paid_at = null;
    invoice.is_overdue = isInvoiceOverdue({
      status: invoice.status,
      due_date: invoice.due_date,
    });
  } else {
    if (invoice.status === 'paid' || invoice.status === 'partially_paid') {
      invoice.status = invoice.viewed_at ? 'viewed' : 'sent';
    }
    invoice.paid_at = null;
    invoice.is_overdue = isInvoiceOverdue({
      status: invoice.status,
      due_date: invoice.due_date,
    });
  }

  invoice.updated_at = nowIso;
  return invoice;
}

function appendDemoEvent(
  db: DemoDatabase,
  invoiceId: string,
  type: InvoiceEventType,
  actorId: string | null,
  metadata: Record<string, unknown> = {}
): void {
  db.invoice_events.push({
    id: crypto.randomUUID(),
    business_id: db.business.id,
    invoice_id: invoiceId,
    type,
    actor_id: actorId,
    metadata,
    created_at: new Date().toISOString(),
  });
}

function nextDemoInvoiceNumber(db: DemoDatabase): string {
  const seq = db.business.next_invoice_seq;
  db.business.next_invoice_seq = seq + 1;
  db.business.updated_at = new Date().toISOString();
  const year = getTodayJakarta().slice(0, 4);
  return `${db.business.invoice_prefix}-${year}-${String(seq).padStart(4, '0')}`;
}

function computeClientTotals(
  client: Client,
  invoices: Invoice[],
  defaultCurrency: CurrencyCode
): ClientWithTotals {
  const clientInvoices = invoices.filter(
    (inv) => inv.client_id === client.id && inv.status !== 'void'
  );
  const displayCurrency = client.currency ?? clientInvoices[0]?.currency ?? defaultCurrency;
  const sameCurrency = clientInvoices.filter((inv) => inv.currency === displayCurrency);
  const totalBilled = sameCurrency.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = sameCurrency.reduce((sum, inv) => sum + inv.amount_paid, 0);
  const totalOutstanding = sameCurrency
    .filter((inv) => inv.status === 'sent' || inv.status === 'viewed' || inv.status === 'partially_paid')
    .reduce((sum, inv) => sum + inv.amount_due, 0);

  return {
    ...client,
    invoice_count: clientInvoices.length,
    total_billed: totalBilled,
    total_paid: totalPaid,
    total_outstanding: totalOutstanding,
    display_currency: displayCurrency,
  };
}

async function hydrateSupabaseInvoices(
  client: SupabaseClient,
  rawInvoices: Record<string, unknown>[],
  business: Business,
  prefetchedBankAccounts?: BankAccount[]
): Promise<InvoiceWithRelations[]> {
  if (rawInvoices.length === 0) return [];

  const invoices = rawInvoices.map(normalizeInvoiceRow);
  const invoiceIds = invoices.map((i) => i.id);
  const clientIds = [...new Set(invoices.map((i) => i.client_id))];

  const [clientsRes, banksRes, itemsRes, taxesRes, paymentsRes, linksRes, eventsRes] =
    await Promise.all([
      client.from('clients').select('*').in('id', clientIds),
      prefetchedBankAccounts
        ? Promise.resolve({ data: prefetchedBankAccounts, error: null })
        : client.from('bank_accounts').select('*').eq('business_id', business.id),
      client
        .from('invoice_items')
        .select('*')
        .in('invoice_id', invoiceIds)
        .order('position', { ascending: true }),
      client.from('invoice_taxes').select('*').in('invoice_id', invoiceIds),
      client
        .from('payments')
        .select('*')
        .in('invoice_id', invoiceIds)
        .order('paid_at', { ascending: false }),
      client
        .from('payment_links')
        .select('*')
        .in('invoice_id', invoiceIds)
        .order('created_at', { ascending: false }),
      client
        .from('invoice_events')
        .select('*')
        .in('invoice_id', invoiceIds)
        .order('created_at', { ascending: false }),
    ]);

  const clientMap = new Map(
    (clientsRes.data ?? []).map((row) => {
      const c = normalizeClientRow(row as Record<string, unknown>);
      return [c.id, c];
    })
  );
  const bankAccounts = (banksRes.data ?? []) as BankAccount[];
  const bankMap = new Map(bankAccounts.map((b) => [b.id, b]));
  const defaultBank = bankAccounts.find((b) => b.is_default) ?? null;

  const itemsByInv = new Map<string, InvoiceItem[]>();
  for (const row of itemsRes.data ?? []) {
    const it = normalizeItemRow(row as Record<string, unknown>);
    const list = itemsByInv.get(it.invoice_id) ?? [];
    list.push(it);
    itemsByInv.set(it.invoice_id, list);
  }

  const taxesByInv = new Map<string, InvoiceTax[]>();
  for (const row of taxesRes.data ?? []) {
    const tx = normalizeTaxRow(row as Record<string, unknown>);
    const list = taxesByInv.get(tx.invoice_id) ?? [];
    list.push(tx);
    taxesByInv.set(tx.invoice_id, list);
  }

  const paymentsByInv = new Map<string, Payment[]>();
  for (const row of paymentsRes.data ?? []) {
    const p = normalizePaymentRow(row as Record<string, unknown>);
    const list = paymentsByInv.get(p.invoice_id) ?? [];
    list.push(p);
    paymentsByInv.set(p.invoice_id, list);
  }

  const linksByInv = new Map<string, PaymentLink[]>();
  for (const row of linksRes.data ?? []) {
    const l = normalizePaymentLinkRow(row as Record<string, unknown>);
    const list = linksByInv.get(l.invoice_id) ?? [];
    list.push(l);
    linksByInv.set(l.invoice_id, list);
  }

  const eventsByInv = new Map<string, InvoiceEvent[]>();
  for (const row of eventsRes.data ?? []) {
    const ev = row as InvoiceEvent;
    const list = eventsByInv.get(ev.invoice_id) ?? [];
    list.push(ev);
    eventsByInv.set(ev.invoice_id, list);
  }

  return invoices.map((inv) => {
    const c =
      clientMap.get(inv.client_id) ??
      ({
        id: inv.client_id,
        business_id: business.id,
        name: inv.client_snapshot?.name ?? 'Unknown Client',
        company: inv.client_snapshot?.company ?? null,
        email: inv.client_snapshot?.email ?? null,
        cc_emails: [],
        phone: inv.client_snapshot?.phone ?? null,
        address: inv.client_snapshot?.address ?? null,
        npwp: inv.client_snapshot?.npwp ?? null,
        currency: inv.currency,
        locale: inv.locale,
        notes: null,
        archived_at: null,
        created_at: inv.created_at,
        updated_at: inv.updated_at,
      } satisfies Client);

    return {
      ...inv,
      client: c,
      business,
      bank_account: (inv.bank_account_id ? bankMap.get(inv.bank_account_id) : defaultBank) ?? null,
      items: itemsByInv.get(inv.id) ?? [],
      taxes: taxesByInv.get(inv.id) ?? [],
      payments: paymentsByInv.get(inv.id) ?? [],
      payment_links: linksByInv.get(inv.id) ?? [],
      events: eventsByInv.get(inv.id) ?? [],
    };
  });
}

// ---------------------------------------------------------------------------
// 1. Active Context, Profile, Business, Bank Accounts & Tax Rates
// ---------------------------------------------------------------------------

const loadSupabaseActiveContext = withRequestCache(
  async (): Promise<ActiveContext> => {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const [profileRes, businessRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('businesses').select('*').eq('owner_id', user.id).maybeSingle(),
    ]);

    const nowIso = new Date().toISOString();
    let profile: Profile;
    if (profileRes.data) {
      const profileRow = profileRes.data;
      profile = {
        id: String(profileRow.id),
        email: user.email ?? '',
        full_name: (profileRow.full_name as string | null) ?? null,
        avatar_url: (profileRow.avatar_url as string | null) ?? null,
        locale: (profileRow.locale === 'id' ? 'id' : 'en') as Locale,
        created_at: String(profileRow.created_at),
        updated_at: String(profileRow.updated_at),
      };
    } else {
      const { data: insertedProfile, error: profileErr } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          full_name: normalizeNullableText(
            (user.user_metadata?.full_name as string | undefined) ?? null
          ),
          avatar_url: normalizeNullableText(
            (user.user_metadata?.avatar_url as string | undefined) ?? null
          ),
          locale: 'en',
        })
        .select('*')
        .single();
      if (profileErr || !insertedProfile) {
        throw new Error(profileErr?.message ?? 'Failed to initialize profile');
      }
      profile = {
        id: String(insertedProfile.id),
        email: user.email ?? '',
        full_name: (insertedProfile.full_name as string | null) ?? null,
        avatar_url: (insertedProfile.avatar_url as string | null) ?? null,
        locale: (insertedProfile.locale === 'id' ? 'id' : 'en') as Locale,
        created_at: String(insertedProfile.created_at ?? nowIso),
        updated_at: String(insertedProfile.updated_at ?? nowIso),
      };
    }

    let businessRow = businessRes.data;
    if (!businessRow) {
      const starterName = profile.full_name ? `${profile.full_name} Studio` : 'My Business';
      const { data: createdBiz, error: bizErr } = await supabase
        .from('businesses')
        .insert({
          owner_id: user.id,
          name: starterName,
          email: normalizeNullableText(user.email ?? null),
        })
        .select('*')
        .single();
      if (bizErr || !createdBiz) {
        throw new Error(bizErr?.message ?? 'Failed to initialize business');
      }
      businessRow = createdBiz;
    }

    const business = normalizeBusinessRow(businessRow as Record<string, unknown>);

    const [banksRes, taxesRes] = await Promise.all([
      supabase
        .from('bank_accounts')
        .select('*')
        .eq('business_id', business.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: true }),
      supabase
        .from('tax_rates')
        .select('*')
        .eq('business_id', business.id)
        .is('archived_at', null)
        .order('created_at', { ascending: true }),
    ]);

    return {
      profile,
      business,
      bankAccounts: (banksRes.data ?? []) as BankAccount[],
      taxRates: (taxesRes.data ?? []).map((r) =>
        normalizeTaxRateRow(r as Record<string, unknown>)
      ),
      isDemo: false,
    };
  }
);

export async function getActiveContext(): Promise<ActiveContext> {
  if (isDemoMode()) {
    const db = readDemoStore();
    return {
      profile: db.profile,
      business: db.business,
      bankAccounts: db.bank_accounts,
      taxRates: db.tax_rates.filter((t) => !t.archived_at),
      isDemo: true,
    };
  }

  return loadSupabaseActiveContext();
}

export async function getBusinessProfile(): Promise<ActiveContext> {
  return getActiveContext();
}

export async function updateBusinessProfile(
  input: UpdateBusinessProfileInput
): Promise<Business> {
  const { full_name, locale, ...rawBusinessFields } = input;
  const businessPatch = normalizeBusinessPatch(rawBusinessFields);
  const normalizedFullName =
    full_name !== undefined ? normalizeNullableText(full_name) : undefined;

  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const nowIso = new Date().toISOString();
      if (normalizedFullName !== undefined) {
        db.profile.full_name = normalizedFullName;
        db.profile.updated_at = nowIso;
      }
      if (locale !== undefined) {
        db.profile.locale = locale;
        db.profile.updated_at = nowIso;
      }
      Object.assign(db.business, businessPatch, { updated_at: nowIso });
      return db.business;
    });
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const hasProfileUpdate = normalizedFullName !== undefined || locale !== undefined;
  const hasBusinessUpdate = Object.keys(businessPatch).length > 0;

  const profilePatch: Record<string, unknown> = {};
  if (normalizedFullName !== undefined) profilePatch.full_name = normalizedFullName;
  if (locale !== undefined) profilePatch.locale = locale;

  const [profileUpdateRes, businessUpdateRes] = await Promise.all([
    hasProfileUpdate
      ? supabase.from('profiles').update(profilePatch).eq('id', ctx.profile.id)
      : Promise.resolve({ error: null }),
    hasBusinessUpdate
      ? supabase
          .from('businesses')
          .update(businessPatch)
          .eq('id', ctx.business.id)
          .select('*')
          .single()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (profileUpdateRes.error) {
    throw new Error(profileUpdateRes.error.message);
  }

  if (!hasBusinessUpdate) {
    return ctx.business;
  }

  if (businessUpdateRes.error || !businessUpdateRes.data) {
    throw new Error(
      businessUpdateRes.error?.message ?? 'Failed to update business profile'
    );
  }

  return normalizeBusinessRow(businessUpdateRes.data as Record<string, unknown>);
}

export async function completeOnboarding(
  input: CompleteOnboardingInput
): Promise<Business> {
  const businessName = (input.name ?? input.business_name ?? '').trim();
  const nowIso = new Date().toISOString();
  const resolvedBank =
    input.bank_account ??
    (input.bank_name?.trim() && input.account_number?.trim()
      ? {
          bank_name: input.bank_name.trim(),
          account_name: (input.account_name ?? businessName ?? 'Owner').trim(),
          account_number: input.account_number.trim(),
        }
      : null);

  const businessPatch = normalizeBusinessPatch({
    name: businessName || undefined,
    legal_name: input.legal_name,
    email: input.email,
    phone: input.phone,
    address_line1: input.address_line1,
    address_line2: input.address_line2,
    city: input.city,
    province: input.province,
    postal_code: input.postal_code,
    country: input.country,
    npwp: input.npwp,
    default_currency: input.default_currency,
    payment_terms_days: input.payment_terms_days,
    invoice_prefix: input.invoice_prefix,
    default_notes: input.default_notes,
    default_terms: input.default_terms,
    online_payments_enabled: input.online_payments_enabled,
  });

  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      Object.assign(db.business, businessPatch, {
        onboarding_completed_at: nowIso,
        updated_at: nowIso,
      });

      if (resolvedBank && resolvedBank.bank_name.trim() && resolvedBank.account_number.trim()) {
        db.bank_accounts.forEach((b) => {
          b.is_default = false;
        });
        db.bank_accounts.unshift({
          id: crypto.randomUUID(),
          business_id: db.business.id,
          bank_name: resolvedBank.bank_name.trim(),
          account_name: resolvedBank.account_name.trim(),
          account_number: resolvedBank.account_number.trim(),
          is_default: true,
          created_at: nowIso,
        });
      }

      if (input.apply_default_ppn !== undefined) {
        const ppn = db.tax_rates.find((t) => !t.archived_at && !t.is_withholding && t.rate === 11);
        if (ppn) {
          ppn.is_default = input.apply_default_ppn;
        }
      }

      return db.business;
    });
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const patch: Record<string, unknown> = {
    ...businessPatch,
    onboarding_completed_at: nowIso,
  };

  const { data, error } = await supabase
    .from('businesses')
    .update(patch)
    .eq('id', ctx.business.id)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to complete onboarding');
  }

  const followUps: Promise<unknown>[] = [];

  if (resolvedBank && resolvedBank.bank_name.trim() && resolvedBank.account_number.trim()) {
    followUps.push(
      createBankAccount({
        bank_name: resolvedBank.bank_name.trim(),
        account_name: resolvedBank.account_name.trim(),
        account_number: resolvedBank.account_number.trim(),
        is_default: true,
      })
    );
  }

  if (ctx.taxRates.length === 0) {
    followUps.push(
      (async () => {
        const { error: taxErr } = await supabase.from('tax_rates').insert([
          {
            business_id: ctx.business.id,
            name: 'PPN 11%',
            rate: 11,
            is_withholding: false,
            is_default: input.apply_default_ppn ?? true,
          },
          {
            business_id: ctx.business.id,
            name: 'PPh 23',
            rate: 2,
            is_withholding: true,
            is_default: false,
          },
        ]);
        if (taxErr) {
          throw new Error(taxErr.message);
        }
      })()
    );
  } else if (input.apply_default_ppn !== undefined) {
    const ppn = ctx.taxRates.find((t) => !t.archived_at && !t.is_withholding && t.rate === 11);
    if (ppn) {
      followUps.push(
        (async () => {
          const { error: taxErr } = await supabase
            .from('tax_rates')
            .update({ is_default: Boolean(input.apply_default_ppn) })
            .eq('id', ppn.id)
            .eq('business_id', ctx.business.id);
          if (taxErr) {
            throw new Error(taxErr.message);
          }
        })()
      );
    }
  }

  if (followUps.length > 0) {
    await Promise.all(followUps);
  }

  return normalizeBusinessRow(data as Record<string, unknown>);
}

export async function createBankAccount(
  input: CreateBankAccountInput
): Promise<BankAccount> {
  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const makeDefault = input.is_default ?? db.bank_accounts.length === 0;
      if (makeDefault) {
        db.bank_accounts.forEach((b) => {
          b.is_default = false;
        });
      }
      const account: BankAccount = {
        id: crypto.randomUUID(),
        business_id: db.business.id,
        bank_name: input.bank_name.trim(),
        account_name: input.account_name.trim(),
        account_number: input.account_number.trim(),
        is_default: makeDefault,
        created_at: new Date().toISOString(),
      };
      db.bank_accounts.push(account);
      return account;
    });
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);
  const makeDefault = input.is_default ?? ctx.bankAccounts.length === 0;

  if (makeDefault) {
    const { error: unsetError } = await supabase
      .from('bank_accounts')
      .update({ is_default: false })
      .eq('business_id', ctx.business.id)
      .eq('is_default', true);
    if (unsetError) {
      throw new Error(unsetError.message);
    }
  }

  const { data, error } = await supabase
    .from('bank_accounts')
    .insert({
      business_id: ctx.business.id,
      bank_name: input.bank_name.trim(),
      account_name: input.account_name.trim(),
      account_number: input.account_number.trim(),
      is_default: makeDefault,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to create bank account');
  }

  return data as BankAccount;
}

export async function setDefaultBankAccount(id: string): Promise<void> {
  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const exists = db.bank_accounts.some((b) => b.id === id);
      if (!exists) throw new Error('Bank account not found.');
      db.bank_accounts.forEach((b) => {
        b.is_default = b.id === id;
      });
    });
    return;
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const { data: target, error: findErr } = await supabase
    .from('bank_accounts')
    .select('id, is_default')
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .maybeSingle();

  if (findErr) {
    throw new Error(findErr.message);
  }
  if (!target) {
    throw new Error('Bank account not found.');
  }
  if (target.is_default) {
    return;
  }

  const { error: unsetErr } = await supabase
    .from('bank_accounts')
    .update({ is_default: false })
    .eq('business_id', ctx.business.id)
    .eq('is_default', true);

  if (unsetErr) {
    throw new Error(unsetErr.message);
  }

  const { error: setErr } = await supabase
    .from('bank_accounts')
    .update({ is_default: true })
    .eq('id', id)
    .eq('business_id', ctx.business.id);

  if (setErr) {
    throw new Error(setErr.message);
  }
}

export async function deleteBankAccount(id: string): Promise<void> {
  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const idx = db.bank_accounts.findIndex((b) => b.id === id);
      if (idx === -1) return;
      const [removed] = db.bank_accounts.splice(idx, 1);
      if (removed.is_default && db.bank_accounts.length > 0) {
        db.bank_accounts[0].is_default = true;
      }
      db.invoices.forEach((inv) => {
        if (inv.bank_account_id === id) {
          inv.bank_account_id = db.bank_accounts[0]?.id ?? null;
        }
      });
    });
    return;
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);
  const { data: deleted, error } = await supabase
    .from('bank_accounts')
    .delete()
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .select('id, is_default')
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (deleted?.is_default) {
    const { data: nextDefault } = await supabase
      .from('bank_accounts')
      .select('id')
      .eq('business_id', ctx.business.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextDefault?.id) {
      await supabase
        .from('bank_accounts')
        .update({ is_default: true })
        .eq('id', nextDefault.id)
        .eq('business_id', ctx.business.id);
    }
  }
}

export async function createTaxRate(input: CreateTaxRateInput): Promise<TaxRate> {
  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const tax: TaxRate = {
        id: crypto.randomUUID(),
        business_id: db.business.id,
        name: input.name.trim(),
        rate: input.rate,
        is_withholding: Boolean(input.is_withholding),
        is_default: Boolean(input.is_default),
        archived_at: null,
        created_at: new Date().toISOString(),
      };
      db.tax_rates.push(tax);
      return tax;
    });
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);
  const { data, error } = await supabase
    .from('tax_rates')
    .insert({
      business_id: ctx.business.id,
      name: input.name.trim(),
      rate: input.rate,
      is_withholding: Boolean(input.is_withholding),
      is_default: Boolean(input.is_default),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to create tax rate');
  }

  return normalizeTaxRateRow(data as Record<string, unknown>);
}

export async function toggleDefaultTaxRate(
  id: string,
  isDefault: boolean
): Promise<void> {
  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const target = db.tax_rates.find((t) => t.id === id && !t.archived_at);
      if (!target) throw new Error('Tax rate not found.');
      target.is_default = Boolean(isDefault);
    });
    return;
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);
  const { data, error } = await supabase
    .from('tax_rates')
    .update({ is_default: Boolean(isDefault) })
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .is('archived_at', null)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    throw new Error('Tax rate not found.');
  }
}

export async function deleteTaxRate(id: string): Promise<void> {
  const nowIso = new Date().toISOString();

  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const tax = db.tax_rates.find((t) => t.id === id);
      if (tax) {
        tax.archived_at = nowIso;
        tax.is_default = false;
      }
    });
    return;
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);
  const { error } = await supabase
    .from('tax_rates')
    .update({ archived_at: nowIso, is_default: false })
    .eq('id', id)
    .eq('business_id', ctx.business.id);

  if (error) {
    throw new Error(error.message);
  }
}

// ---------------------------------------------------------------------------
// 2. Clients
// ---------------------------------------------------------------------------

export async function listClients(
  filter: ListClientsFilter = {}
): Promise<ClientWithTotals[]> {
  if (isDemoMode()) {
    const db = readDemoStore();
    const query = filter.search?.trim().toLowerCase() ?? '';
    return db.clients
      .filter((c) => (filter.includeArchived ? true : !c.archived_at))
      .filter((c) => {
        if (!query) return true;
        return (
          c.name.toLowerCase().includes(query) ||
          (c.company?.toLowerCase().includes(query) ?? false) ||
          (c.email?.toLowerCase().includes(query) ?? false)
        );
      })
      .map((c) => computeClientTotals(c, db.invoices, db.business.default_currency))
      .sort((a, b) => (a.company ?? a.name).localeCompare(b.company ?? b.name));
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  let clientQuery = supabase
    .from('clients')
    .select('*')
    .eq('business_id', ctx.business.id)
    .order('name', { ascending: true });

  if (!filter.includeArchived) {
    clientQuery = clientQuery.is('archived_at', null);
  }

  const [clientsRes, invoicesRes] = await Promise.all([
    clientQuery,
    supabase
      .from('invoices')
      .select('id, business_id, client_id, number, status, is_overdue, issue_date, due_date, currency, locale, discount_type, discount_value, subtotal, discount_total, tax_total, total, amount_paid, amount_due, public_token, created_at, updated_at')
      .eq('business_id', ctx.business.id),
  ]);

  if (clientsRes.error) {
    throw new Error(clientsRes.error.message);
  }

  const allInvoices = (invoicesRes.data ?? []).map((r) =>
    normalizeInvoiceRow(r as Record<string, unknown>)
  );
  const query = filter.search?.trim().toLowerCase() ?? '';

  return (clientsRes.data ?? [])
    .map((r) => normalizeClientRow(r as Record<string, unknown>))
    .filter((c) => {
      if (!query) return true;
      return (
        c.name.toLowerCase().includes(query) ||
        (c.company?.toLowerCase().includes(query) ?? false) ||
        (c.email?.toLowerCase().includes(query) ?? false)
      );
    })
    .map((c) => computeClientTotals(c, allInvoices, ctx.business.default_currency));
}

export async function getClientById(
  id: string
): Promise<(ClientWithTotals & { invoices: Invoice[] }) | null> {
  if (isDemoMode()) {
    const db = readDemoStore();
    const client = db.clients.find((c) => c.id === id);
    if (!client) return null;

    const invoices = db.invoices
      .filter((inv) => inv.client_id === id)
      .map((inv) => ({
        ...inv,
        is_overdue: isInvoiceOverdue({ status: inv.status, due_date: inv.due_date }),
      }))
      .sort((a, b) => b.issue_date.localeCompare(a.issue_date));

    return {
      ...computeClientTotals(client, invoices, db.business.default_currency),
      invoices,
    };
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const [clientRes, invoicesRes] = await Promise.all([
    supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .eq('business_id', ctx.business.id)
      .maybeSingle(),
    supabase
      .from('invoices')
      .select('*')
      .eq('client_id', id)
      .eq('business_id', ctx.business.id)
      .order('issue_date', { ascending: false }),
  ]);

  if (!clientRes.data) return null;

  const client = normalizeClientRow(clientRes.data as Record<string, unknown>);
  const invoices = (invoicesRes.data ?? []).map((r) =>
    normalizeInvoiceRow(r as Record<string, unknown>)
  );

  return {
    ...computeClientTotals(client, invoices, ctx.business.default_currency),
    invoices,
  };
}

export async function createClient(input: CreateClientInput): Promise<Client> {
  const nowIso = new Date().toISOString();
  const cleanCcEmails = (input.cc_emails ?? [])
    .map((e) => e.trim())
    .filter((e) => e.length > 0);

  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const client: Client = {
        id: crypto.randomUUID(),
        business_id: db.business.id,
        name: input.name.trim(),
        company: normalizeNullableText(input.company),
        email: normalizeNullableText(input.email),
        cc_emails: cleanCcEmails,
        phone: normalizeNullableText(input.phone),
        address: normalizeNullableText(input.address),
        npwp: normalizeNullableText(input.npwp),
        currency: input.currency ?? null,
        locale: input.locale ?? 'en',
        notes: normalizeNullableText(input.notes),
        archived_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      db.clients.push(client);
      return client;
    });
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const { data, error } = await supabase
    .from('clients')
    .insert({
      business_id: ctx.business.id,
      name: input.name.trim(),
      company: normalizeNullableText(input.company),
      email: normalizeNullableText(input.email),
      cc_emails: cleanCcEmails,
      phone: normalizeNullableText(input.phone),
      address: normalizeNullableText(input.address),
      npwp: normalizeNullableText(input.npwp),
      currency: input.currency ?? null,
      locale: input.locale ?? 'en',
      notes: normalizeNullableText(input.notes),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to create client');
  }

  return normalizeClientRow(data as Record<string, unknown>);
}

export async function updateClient(
  id: string,
  input: UpdateClientInput
): Promise<Client> {
  const nowIso = new Date().toISOString();
  const cleanCcEmails =
    input.cc_emails !== undefined
      ? input.cc_emails.map((e) => e.trim()).filter((e) => e.length > 0)
      : undefined;

  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const client = db.clients.find((c) => c.id === id);
      if (!client) throw new Error('Client not found');

      if (input.name !== undefined) client.name = input.name.trim();
      if (input.company !== undefined) client.company = normalizeNullableText(input.company);
      if (input.email !== undefined) client.email = normalizeNullableText(input.email);
      if (cleanCcEmails !== undefined) client.cc_emails = cleanCcEmails;
      if (input.phone !== undefined) client.phone = normalizeNullableText(input.phone);
      if (input.address !== undefined) client.address = normalizeNullableText(input.address);
      if (input.npwp !== undefined) client.npwp = normalizeNullableText(input.npwp);
      if (input.currency !== undefined) client.currency = input.currency;
      if (input.locale !== undefined) client.locale = input.locale;
      if (input.notes !== undefined) client.notes = normalizeNullableText(input.notes);
      client.updated_at = nowIso;

      return client;
    });
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.company !== undefined) patch.company = normalizeNullableText(input.company);
  if (input.email !== undefined) patch.email = normalizeNullableText(input.email);
  if (cleanCcEmails !== undefined) patch.cc_emails = cleanCcEmails;
  if (input.phone !== undefined) patch.phone = normalizeNullableText(input.phone);
  if (input.address !== undefined) patch.address = normalizeNullableText(input.address);
  if (input.npwp !== undefined) patch.npwp = normalizeNullableText(input.npwp);
  if (input.currency !== undefined) patch.currency = input.currency;
  if (input.locale !== undefined) patch.locale = input.locale;
  if (input.notes !== undefined) patch.notes = normalizeNullableText(input.notes);

  const { data, error } = await supabase
    .from('clients')
    .update(patch)
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to update client');
  }

  return normalizeClientRow(data as Record<string, unknown>);
}

export async function archiveClient(id: string): Promise<Client> {
  const nowIso = new Date().toISOString();

  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const client = db.clients.find((c) => c.id === id);
      if (!client) throw new Error('Client not found');
      client.archived_at = nowIso;
      client.updated_at = nowIso;
      return client;
    });
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from('clients')
    .update({ archived_at: nowIso })
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to archive client');
  }

  return normalizeClientRow(data as Record<string, unknown>);
}

// ---------------------------------------------------------------------------
// 3. Invoices
// ---------------------------------------------------------------------------

export async function listInvoices(
  filter: ListInvoicesFilter = {}
): Promise<InvoiceWithRelations[]> {
  let hydrated: InvoiceWithRelations[];

  if (isDemoMode()) {
    const db = readDemoStore();
    hydrated = db.invoices
      .map((inv) => hydrateDemoInvoice(db, inv))
      .sort(
        (a, b) =>
          b.issue_date.localeCompare(a.issue_date) ||
          b.created_at.localeCompare(a.created_at)
      );
  } else {
    const [ctx, supabase] = await Promise.all([
      getActiveContext(),
      createSupabaseServerClient(),
    ]);

    let query = supabase
      .from('invoices')
      .select('*')
      .eq('business_id', ctx.business.id)
      .order('issue_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (filter.clientId) {
      query = query.eq('client_id', filter.clientId);
    }
    if (filter.currency) {
      query = query.eq('currency', filter.currency);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    hydrated = await hydrateSupabaseInvoices(
      supabase,
      (data ?? []) as Record<string, unknown>[],
      ctx.business,
      ctx.bankAccounts
    );
  }

  const search = filter.search?.trim().toLowerCase() ?? '';
  let filtered = hydrated.filter((inv) => {
    if (filter.clientId && inv.client_id !== filter.clientId) return false;
    if (filter.currency && inv.currency !== filter.currency) return false;

    if (filter.status && filter.status !== 'all') {
      if (filter.status === 'overdue') {
        if (!inv.is_overdue) return false;
      } else if (inv.status !== filter.status) {
        return false;
      }
    }

    if (search) {
      const haystack = [
        inv.number,
        inv.client.name,
        inv.client.company ?? '',
        inv.client.email ?? '',
        inv.notes ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  if (filter.limit && filter.limit > 0) {
    filtered = filtered.slice(0, filter.limit);
  }

  return filtered;
}

export async function getInvoiceById(
  id: string
): Promise<InvoiceWithRelations | null> {
  if (isDemoMode()) {
    const db = readDemoStore();
    const inv = db.invoices.find((i) => i.id === id);
    return inv ? hydrateDemoInvoice(db, inv) : null;
  }

  const [ctx, supabase] = await Promise.all([
    getActiveContext(),
    createSupabaseServerClient(),
  ]);

  const { data } = await supabase
    .from('invoices')
    .select('*')
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .maybeSingle();

  if (!data) return null;

  const [hydrated] = await hydrateSupabaseInvoices(
    supabase,
    [data as Record<string, unknown>],
    ctx.business,
    ctx.bankAccounts
  );
  return hydrated ?? null;
}

export async function getPublicInvoiceByToken(
  token: string,
  options: { recordView?: boolean } = {}
): Promise<InvoiceWithRelations | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;

  if (isDemoMode()) {
    const db = readDemoStore();
    const inv = db.invoices.find((i) => i.public_token === cleanToken);
    if (!inv || inv.status === 'draft') return null;

    if (options.recordView !== false && inv.status === 'sent') {
      mutateDemoStore((draft) => {
        const target = draft.invoices.find((i) => i.id === inv.id);
        if (target && target.status === 'sent') {
          const nowIso = new Date().toISOString();
          target.status = 'viewed';
          target.viewed_at = target.viewed_at ?? nowIso;
          target.updated_at = nowIso;
          appendDemoEvent(draft, target.id, 'viewed', null, {});
        }
      });
    }

    const latestDb = readDemoStore();
    const updated = latestDb.invoices.find((i) => i.id === inv.id);
    return updated ? hydrateDemoInvoice(latestDb, updated) : null;
  }

  const admin = createSupabaseAdminClient();
  const { data: invRow } = await admin
    .from('invoices')
    .select('*')
    .eq('public_token', cleanToken)
    .neq('status', 'draft')
    .maybeSingle();

  if (!invRow) return null;

  const invoiceId = String(invRow.id);
  const businessId = String(invRow.business_id);

  const shouldRecordView =
    options.recordView !== false && invRow.status === 'sent';
  const nowIso = new Date().toISOString();

  const bizQuery = admin
    .from('businesses')
    .select('*')
    .eq('id', businessId)
    .single();

  let bizRow: Record<string, unknown> | null = null;
  if (shouldRecordView) {
    const [, , bizRes] = await Promise.all([
      admin
        .from('invoices')
        .update({
          status: 'viewed',
          viewed_at: invRow.viewed_at ?? nowIso,
        })
        .eq('id', invoiceId)
        .eq('status', 'sent'),
      admin.from('invoice_events').insert({
        business_id: businessId,
        invoice_id: invoiceId,
        type: 'viewed',
        actor_id: null,
        metadata: {},
      }),
      bizQuery,
    ]);

    invRow.status = 'viewed';
    invRow.viewed_at = invRow.viewed_at ?? nowIso;
    bizRow = (bizRes.data as Record<string, unknown> | null) ?? null;
  } else {
    const { data } = await bizQuery;
    bizRow = (data as Record<string, unknown> | null) ?? null;
  }

  if (!bizRow) return null;

  const business = normalizeBusinessRow(bizRow as Record<string, unknown>);
  const [hydrated] = await hydrateSupabaseInvoices(
    admin,
    [invRow as Record<string, unknown>],
    business
  );
  return hydrated ?? null;
}

export async function createInvoice(
  input: CreateInvoiceInput
): Promise<InvoiceWithRelations> {
  const itemsInput = input.items ?? [];
  const taxesInput = input.taxes ?? [];
  const discountType: DiscountType = input.discount_type ?? 'none';
  const discountValue = input.discount_value ?? 0;

  const totals = calculateInvoiceTotals({
    items: itemsInput.map((it) => ({ quantity: it.quantity, unit_price: it.unit_price })),
    discount_type: discountType,
    discount_value: discountValue,
    taxes: taxesInput.map((tx) => ({ rate: tx.rate, is_withholding: tx.is_withholding })),
    amount_paid: 0,
  });

  if (isDemoMode()) {
    const invoiceId = mutateDemoStore((db) => {
      const client = db.clients.find((c) => c.id === input.client_id);
      if (!client) throw new Error('Client not found');

      const nowIso = new Date().toISOString();
      const id = crypto.randomUUID();
      const number = input.number?.trim() || nextDemoInvoiceNumber(db);
      const bankAccountId =
        input.bank_account_id !== undefined
          ? input.bank_account_id
          : db.bank_accounts.find((b) => b.is_default)?.id ?? null;

      const invoice: Invoice = {
        id,
        business_id: db.business.id,
        client_id: client.id,
        number,
        status: 'draft',
        is_overdue: false,
        issue_date: input.issue_date,
        due_date: input.due_date,
        currency: input.currency,
        locale: input.locale ?? client.locale ?? db.profile.locale,
        discount_type: discountType,
        discount_value: discountValue,
        subtotal: totals.subtotal,
        discount_total: totals.discount_total,
        tax_total: totals.tax_total,
        total: totals.total,
        amount_paid: 0,
        amount_due: totals.amount_due,
        notes: input.notes ?? db.business.default_notes,
        terms: input.terms ?? db.business.default_terms,
        bank_account_id: bankAccountId,
        public_token: generatePublicToken(),
        client_snapshot: null,
        business_snapshot: null,
        sent_at: null,
        viewed_at: null,
        paid_at: null,
        voided_at: null,
        void_reason: null,
        last_reminded_at: null,
        pdf_path: null,
        pdf_generated_at: null,
        created_by: db.profile.id,
        created_at: nowIso,
        updated_at: nowIso,
      };

      db.invoices.unshift(invoice);

      itemsInput.forEach((it, idx) => {
        db.invoice_items.push({
          id: crypto.randomUUID(),
          invoice_id: id,
          position: idx,
          description: it.description.trim(),
          quantity: it.quantity,
          unit: it.unit?.trim() || null,
          unit_price: it.unit_price,
          amount: totals.item_amounts[idx],
        });
      });

      taxesInput.forEach((tx, idx) => {
        db.invoice_taxes.push({
          id: crypto.randomUUID(),
          invoice_id: id,
          tax_rate_id: tx.tax_rate_id ?? null,
          name: tx.name.trim(),
          rate: tx.rate,
          is_withholding: tx.is_withholding,
          amount: totals.tax_amounts[idx],
        });
      });

      appendDemoEvent(db, id, 'created', db.profile.id, { number });
      return id;
    });

    if (input.send_immediately) {
      return markInvoiceSent(invoiceId);
    }

    const created = await getInvoiceById(invoiceId);
    if (!created) throw new Error('Failed to load created invoice');
    return created;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  let number = input.number?.trim();
  if (!number) {
    const { data: generatedNumber, error: numErr } = await supabase.rpc(
      'next_invoice_number',
      { b: ctx.business.id }
    );
    if (numErr || !generatedNumber) {
      throw new Error(numErr?.message ?? 'Failed to generate invoice number');
    }
    number = String(generatedNumber);
  }

  const bankAccountId =
    input.bank_account_id !== undefined
      ? input.bank_account_id
      : ctx.bankAccounts.find((b) => b.is_default)?.id ?? null;

  const { data: insertedInv, error: invErr } = await supabase
    .from('invoices')
    .insert({
      business_id: ctx.business.id,
      client_id: input.client_id,
      number,
      status: 'draft',
      issue_date: input.issue_date,
      due_date: input.due_date,
      currency: input.currency,
      locale: input.locale ?? ctx.profile.locale,
      discount_type: discountType,
      discount_value: discountValue,
      subtotal: totals.subtotal,
      discount_total: totals.discount_total,
      tax_total: totals.tax_total,
      total: totals.total,
      amount_paid: 0,
      notes: input.notes ?? ctx.business.default_notes,
      terms: input.terms ?? ctx.business.default_terms,
      bank_account_id: bankAccountId,
      created_by: ctx.profile.id,
    })
    .select('*')
    .single();

  if (invErr || !insertedInv) {
    throw new Error(invErr?.message ?? 'Failed to create invoice');
  }

  const invoiceId = String(insertedInv.id);

  const [itemsRes, taxesRes] = await Promise.all([
    itemsInput.length > 0
      ? supabase.from('invoice_items').insert(
          itemsInput.map((it, idx) => ({
            invoice_id: invoiceId,
            position: idx,
            description: it.description.trim(),
            quantity: it.quantity,
            unit: it.unit?.trim() || null,
            unit_price: it.unit_price,
            amount: totals.item_amounts[idx],
          }))
        )
      : Promise.resolve({ error: null }),
    taxesInput.length > 0
      ? supabase.from('invoice_taxes').insert(
          taxesInput.map((tx, idx) => ({
            invoice_id: invoiceId,
            tax_rate_id: tx.tax_rate_id ?? null,
            name: tx.name.trim(),
            rate: tx.rate,
            is_withholding: tx.is_withholding,
            amount: totals.tax_amounts[idx],
          }))
        )
      : Promise.resolve({ error: null }),
    supabase.from('invoice_events').insert({
      business_id: ctx.business.id,
      invoice_id: invoiceId,
      type: 'created',
      actor_id: ctx.profile.id,
      metadata: { number },
    }),
  ]);

  if (itemsRes.error) throw new Error(itemsRes.error.message);
  if (taxesRes.error) throw new Error(taxesRes.error.message);

  if (input.send_immediately) {
    return markInvoiceSent(invoiceId);
  }

  const created = await getInvoiceById(invoiceId);
  if (!created) throw new Error('Failed to load created invoice');
  return created;
}

export async function updateInvoice(
  id: string,
  input: UpdateInvoiceInput
): Promise<InvoiceWithRelations> {
  const existing = await getInvoiceById(id);
  if (!existing) throw new Error('Invoice not found');
  if (existing.status === 'paid' || existing.status === 'void') {
    throw new Error(`Cannot edit an invoice with status "${existing.status}"`);
  }

  const nextItems =
    input.items ??
    existing.items.map((it) => ({
      description: it.description,
      quantity: it.quantity,
      unit: it.unit,
      unit_price: it.unit_price,
    }));

  const nextTaxes =
    input.taxes ??
    existing.taxes.map((tx) => ({
      tax_rate_id: tx.tax_rate_id,
      name: tx.name,
      rate: tx.rate,
      is_withholding: tx.is_withholding,
    }));

  const discountType = input.discount_type ?? existing.discount_type;
  const discountValue = input.discount_value ?? existing.discount_value;

  const totals = calculateInvoiceTotals({
    items: nextItems.map((it) => ({ quantity: it.quantity, unit_price: it.unit_price })),
    discount_type: discountType,
    discount_value: discountValue,
    taxes: nextTaxes.map((tx) => ({ rate: tx.rate, is_withholding: tx.is_withholding })),
    amount_paid: existing.amount_paid,
  });

  const nextDueDate = input.due_date ?? existing.due_date;
  const nextIsOverdue = isInvoiceOverdue({
    status: existing.status,
    due_date: nextDueDate,
  });

  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const inv = db.invoices.find((i) => i.id === id);
      if (!inv) throw new Error('Invoice not found');
      const nowIso = new Date().toISOString();

      if (input.client_id !== undefined) inv.client_id = input.client_id;
      if (input.number !== undefined) inv.number = input.number.trim();
      if (input.issue_date !== undefined) inv.issue_date = input.issue_date;
      if (input.due_date !== undefined) inv.due_date = input.due_date;
      if (input.currency !== undefined) inv.currency = input.currency;
      if (input.locale !== undefined) inv.locale = input.locale;
      if (input.notes !== undefined) inv.notes = input.notes;
      if (input.terms !== undefined) inv.terms = input.terms;
      if (input.bank_account_id !== undefined) inv.bank_account_id = input.bank_account_id;

      inv.discount_type = discountType;
      inv.discount_value = discountValue;
      inv.subtotal = totals.subtotal;
      inv.discount_total = totals.discount_total;
      inv.tax_total = totals.tax_total;
      inv.total = totals.total;
      inv.amount_due = totals.amount_due;
      inv.is_overdue = nextIsOverdue;
      inv.updated_at = nowIso;

      if (input.items !== undefined) {
        db.invoice_items = db.invoice_items.filter((it) => it.invoice_id !== id);
        nextItems.forEach((it, idx) => {
          db.invoice_items.push({
            id: crypto.randomUUID(),
            invoice_id: id,
            position: idx,
            description: it.description.trim(),
            quantity: it.quantity,
            unit: it.unit?.trim() || null,
            unit_price: it.unit_price,
            amount: totals.item_amounts[idx],
          });
        });
      }

      if (input.taxes !== undefined) {
        db.invoice_taxes = db.invoice_taxes.filter((tx) => tx.invoice_id !== id);
        nextTaxes.forEach((tx, idx) => {
          db.invoice_taxes.push({
            id: crypto.randomUUID(),
            invoice_id: id,
            tax_rate_id: tx.tax_rate_id ?? null,
            name: tx.name.trim(),
            rate: tx.rate,
            is_withholding: tx.is_withholding,
            amount: totals.tax_amounts[idx],
          });
        });
      }

      // Expire pending payment links if a sent/open invoice is modified
      if (inv.status !== 'draft') {
        db.payment_links.forEach((link) => {
          if (link.invoice_id === id && link.status === 'pending') {
            link.status = 'expired';
          }
        });
      }

      appendDemoEvent(db, id, 'updated', db.profile.id, {
        total: totals.total,
      });
    });

    const updated = await getInvoiceById(id);
    if (!updated) throw new Error('Failed to load updated invoice');
    return updated;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const patch: Record<string, unknown> = {
    discount_type: discountType,
    discount_value: discountValue,
    subtotal: totals.subtotal,
    discount_total: totals.discount_total,
    tax_total: totals.tax_total,
    total: totals.total,
    is_overdue: nextIsOverdue,
  };
  if (input.client_id !== undefined) patch.client_id = input.client_id;
  if (input.number !== undefined) patch.number = input.number.trim();
  if (input.issue_date !== undefined) patch.issue_date = input.issue_date;
  if (input.due_date !== undefined) patch.due_date = input.due_date;
  if (input.currency !== undefined) patch.currency = input.currency;
  if (input.locale !== undefined) patch.locale = input.locale;
  if (input.notes !== undefined) patch.notes = input.notes;
  if (input.terms !== undefined) patch.terms = input.terms;
  if (input.bank_account_id !== undefined) patch.bank_account_id = input.bank_account_id;

  const { error: updErr } = await supabase
    .from('invoices')
    .update(patch)
    .eq('id', id)
    .eq('business_id', ctx.business.id);

  if (updErr) throw new Error(updErr.message);

  if (input.items !== undefined) {
    await supabase.from('invoice_items').delete().eq('invoice_id', id);
    if (nextItems.length > 0) {
      const { error: itemsErr } = await supabase.from('invoice_items').insert(
        nextItems.map((it, idx) => ({
          invoice_id: id,
          position: idx,
          description: it.description.trim(),
          quantity: it.quantity,
          unit: it.unit?.trim() || null,
          unit_price: it.unit_price,
          amount: totals.item_amounts[idx],
        }))
      );
      if (itemsErr) throw new Error(itemsErr.message);
    }
  }

  if (input.taxes !== undefined) {
    await supabase.from('invoice_taxes').delete().eq('invoice_id', id);
    if (nextTaxes.length > 0) {
      const { error: taxesErr } = await supabase.from('invoice_taxes').insert(
        nextTaxes.map((tx, idx) => ({
          invoice_id: id,
          tax_rate_id: tx.tax_rate_id ?? null,
          name: tx.name.trim(),
          rate: tx.rate,
          is_withholding: tx.is_withholding,
          amount: totals.tax_amounts[idx],
        }))
      );
      if (taxesErr) throw new Error(taxesErr.message);
    }
  }

  if (existing.status !== 'draft') {
    const admin = createSupabaseAdminClient();
    await admin
      .from('payment_links')
      .update({ status: 'expired' })
      .eq('invoice_id', id)
      .eq('status', 'pending');
  }

  await supabase.from('invoice_events').insert({
    business_id: ctx.business.id,
    invoice_id: id,
    type: 'updated',
    actor_id: ctx.profile.id,
    metadata: { total: totals.total },
  });

  const updated = await getInvoiceById(id);
  if (!updated) throw new Error('Failed to load updated invoice');
  return updated;
}

export async function deleteDraftInvoice(id: string): Promise<void> {
  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const inv = db.invoices.find((i) => i.id === id);
      if (!inv) throw new Error('Invoice not found');
      if (inv.status !== 'draft') {
        throw new Error('Only draft invoices can be deleted. Void sent invoices instead.');
      }
      db.invoices = db.invoices.filter((i) => i.id !== id);
      db.invoice_items = db.invoice_items.filter((it) => it.invoice_id !== id);
      db.invoice_taxes = db.invoice_taxes.filter((tx) => tx.invoice_id !== id);
      db.invoice_events = db.invoice_events.filter((ev) => ev.invoice_id !== id);
      db.payment_links = db.payment_links.filter((l) => l.invoice_id !== id);
    });
    return;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const { data: inv } = await supabase
    .from('invoices')
    .select('status')
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .maybeSingle();

  if (!inv) throw new Error('Invoice not found');
  if (inv.status !== 'draft') {
    throw new Error('Only draft invoices can be deleted. Void sent invoices instead.');
  }

  const { error } = await supabase
    .from('invoices')
    .delete()
    .eq('id', id)
    .eq('business_id', ctx.business.id)
    .eq('status', 'draft');

  if (error) throw new Error(error.message);
}

export async function duplicateInvoice(
  id: string
): Promise<InvoiceWithRelations> {
  const source = await getInvoiceById(id);
  if (!source) throw new Error('Invoice not found');

  const today = getTodayJakarta();
  const dueDate = addDaysToYmd(today, source.business.payment_terms_days || 14);

  const cloned = await createInvoice({
    client_id: source.client_id,
    issue_date: today,
    due_date: dueDate,
    currency: source.currency,
    locale: source.locale,
    discount_type: source.discount_type,
    discount_value: source.discount_value,
    items: source.items.map((it) => ({
      description: it.description,
      quantity: it.quantity,
      unit: it.unit,
      unit_price: it.unit_price,
    })),
    taxes: source.taxes.map((tx) => ({
      tax_rate_id: tx.tax_rate_id,
      name: tx.name,
      rate: tx.rate,
      is_withholding: tx.is_withholding,
    })),
    notes: source.notes,
    terms: source.terms,
    bank_account_id: source.bank_account_id,
  });

  if (isDemoMode()) {
    mutateDemoStore((db) => {
      appendDemoEvent(db, cloned.id, 'duplicated', db.profile.id, {
        from_invoice_id: source.id,
        from_number: source.number,
      });
    });
  } else {
    const ctx = await getActiveContext();
    const supabase = await createSupabaseServerClient();
    await supabase.from('invoice_events').insert({
      business_id: ctx.business.id,
      invoice_id: cloned.id,
      type: 'duplicated',
      actor_id: ctx.profile.id,
      metadata: { from_invoice_id: source.id, from_number: source.number },
    });
  }

  return (await getInvoiceById(cloned.id)) ?? cloned;
}

export async function markInvoiceSent(
  id: string,
  options: MarkInvoiceSentOptions = {}
): Promise<InvoiceWithRelations> {
  const existing = await getInvoiceById(id);
  if (!existing) throw new Error('Invoice not found');
  if (existing.status === 'void') {
    throw new Error('Cannot send a void invoice');
  }

  const nowIso = new Date().toISOString();
  const businessSnapshot =
    existing.business_snapshot ??
    buildBusinessSnapshot(existing.business, existing.bank_account);
  const clientSnapshot =
    existing.client_snapshot ?? buildClientSnapshot(existing.client);

  const nextStatus: InvoiceStatus =
    existing.status === 'draft' ? 'sent' : existing.status;
  const nextIsOverdue = isInvoiceOverdue({
    status: nextStatus,
    due_date: existing.due_date,
  });

  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const inv = db.invoices.find((i) => i.id === id);
      if (!inv) throw new Error('Invoice not found');

      inv.status = nextStatus;
      inv.is_overdue = nextIsOverdue;
      inv.business_snapshot = businessSnapshot;
      inv.client_snapshot = clientSnapshot;
      inv.sent_at = inv.sent_at ?? nowIso;
      if (options.isReminder) {
        inv.last_reminded_at = nowIso;
      }
      inv.updated_at = nowIso;

      appendDemoEvent(
        db,
        id,
        options.isReminder ? 'reminder_sent' : 'sent',
        db.profile.id,
        {
          to: options.emailLog?.to_email ?? existing.client.email,
        }
      );

      if (options.emailLog) {
        db.email_logs.push({
          id: crypto.randomUUID(),
          business_id: db.business.id,
          invoice_id: id,
          type: options.emailLog.type,
          to_email: options.emailLog.to_email,
          cc_emails: options.emailLog.cc_emails ?? [],
          subject: options.emailLog.subject,
          provider_message_id: options.emailLog.provider_message_id ?? null,
          status: options.emailLog.status ?? 'sent',
          error: options.emailLog.error ?? null,
          created_at: nowIso,
        });
      }
    });

    const updated = await getInvoiceById(id);
    if (!updated) throw new Error('Failed to load sent invoice');
    return updated;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const patch: Record<string, unknown> = {
    status: nextStatus,
    is_overdue: nextIsOverdue,
    business_snapshot: businessSnapshot,
    client_snapshot: clientSnapshot,
    sent_at: existing.sent_at ?? nowIso,
  };
  if (options.isReminder) {
    patch.last_reminded_at = nowIso;
  }

  const { error } = await supabase
    .from('invoices')
    .update(patch)
    .eq('id', id)
    .eq('business_id', ctx.business.id);

  if (error) throw new Error(error.message);

  const postSendTasks: Promise<unknown>[] = [
    Promise.resolve(
      supabase.from('invoice_events').insert({
        business_id: ctx.business.id,
        invoice_id: id,
        type: options.isReminder ? 'reminder_sent' : 'sent',
        actor_id: ctx.profile.id,
        metadata: { to: options.emailLog?.to_email ?? existing.client.email },
      })
    ),
  ];

  if (options.emailLog) {
    const admin = createSupabaseAdminClient();
    postSendTasks.push(
      Promise.resolve(
        admin.from('email_logs').insert({
          business_id: ctx.business.id,
          invoice_id: id,
          type: options.emailLog.type,
          to_email: options.emailLog.to_email,
          cc_emails: options.emailLog.cc_emails ?? [],
          subject: options.emailLog.subject,
          provider_message_id: options.emailLog.provider_message_id ?? null,
          status: options.emailLog.status ?? 'sent',
          error: options.emailLog.error ?? null,
        })
      )
    );
  }

  await Promise.all(postSendTasks);

  const updated = await getInvoiceById(id);
  if (!updated) throw new Error('Failed to load sent invoice');
  return updated;
}

export async function voidInvoice(
  id: string,
  reason?: string
): Promise<InvoiceWithRelations> {
  const existing = await getInvoiceById(id);
  if (!existing) throw new Error('Invoice not found');
  if (existing.status === 'void') return existing;
  if (existing.status === 'paid' || existing.amount_paid > 0) {
    throw new Error('Cannot void an invoice with recorded payments. Remove payments first.');
  }

  const nowIso = new Date().toISOString();
  const cleanReason = reason?.trim() || null;

  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const inv = db.invoices.find((i) => i.id === id);
      if (!inv) throw new Error('Invoice not found');
      inv.status = 'void';
      inv.is_overdue = false;
      inv.voided_at = nowIso;
      inv.void_reason = cleanReason;
      inv.updated_at = nowIso;

      db.payment_links.forEach((link) => {
        if (link.invoice_id === id && link.status === 'pending') {
          link.status = 'expired';
        }
      });

      appendDemoEvent(db, id, 'voided', db.profile.id, { reason: cleanReason });
    });

    const updated = await getInvoiceById(id);
    if (!updated) throw new Error('Failed to load voided invoice');
    return updated;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from('invoices')
    .update({
      status: 'void',
      is_overdue: false,
      voided_at: nowIso,
      void_reason: cleanReason,
    })
    .eq('id', id)
    .eq('business_id', ctx.business.id);

  if (error) throw new Error(error.message);

  const admin = createSupabaseAdminClient();
  await Promise.all([
    admin
      .from('payment_links')
      .update({ status: 'expired' })
      .eq('invoice_id', id)
      .eq('status', 'pending'),
    supabase.from('invoice_events').insert({
      business_id: ctx.business.id,
      invoice_id: id,
      type: 'voided',
      actor_id: ctx.profile.id,
      metadata: { reason: cleanReason },
    }),
  ]);

  const updated = await getInvoiceById(id);
  if (!updated) throw new Error('Failed to load voided invoice');
  return updated;
}

export async function regeneratePublicToken(
  id: string
): Promise<InvoiceWithRelations> {
  const newToken = generatePublicToken();
  const nowIso = new Date().toISOString();

  if (isDemoMode()) {
    mutateDemoStore((db) => {
      const inv = db.invoices.find((i) => i.id === id);
      if (!inv) throw new Error('Invoice not found');
      inv.public_token = newToken;
      inv.updated_at = nowIso;
      appendDemoEvent(db, id, 'link_regenerated', db.profile.id, {});
    });

    const updated = await getInvoiceById(id);
    if (!updated) throw new Error('Invoice not found');
    return updated;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from('invoices')
    .update({ public_token: newToken })
    .eq('id', id)
    .eq('business_id', ctx.business.id);

  if (error) throw new Error(error.message);

  await supabase.from('invoice_events').insert({
    business_id: ctx.business.id,
    invoice_id: id,
    type: 'link_regenerated',
    actor_id: ctx.profile.id,
    metadata: {},
  });

  const updated = await getInvoiceById(id);
  if (!updated) throw new Error('Invoice not found');
  return updated;
}

// ---------------------------------------------------------------------------
// 4. Payments, Payment Links & Webhooks
// ---------------------------------------------------------------------------

export async function recordPayment(
  input: RecordPaymentInput
): Promise<{ payment: Payment; invoice: InvoiceWithRelations }> {
  if (input.amount <= 0) {
    throw new Error('Payment amount must be greater than zero');
  }

  const existing = await getInvoiceById(input.invoice_id);
  if (!existing) throw new Error('Invoice not found');
  if (existing.status === 'void' || existing.status === 'draft') {
    throw new Error(`Cannot record a payment on a ${existing.status} invoice`);
  }

  const paidAt = input.paid_at ?? new Date().toISOString();
  const source: PaymentSource = input.source ?? 'manual';

  if (isDemoMode()) {
    const payment = mutateDemoStore((db) => {
      const p: Payment = {
        id: crypto.randomUUID(),
        business_id: db.business.id,
        invoice_id: existing.id,
        payment_link_id: input.payment_link_id ?? null,
        amount: Math.round(input.amount),
        currency: existing.currency,
        method: input.method,
        source,
        paid_at: paidAt,
        reference: input.reference?.trim() || null,
        notes: input.notes?.trim() || null,
        provider_fee: input.provider_fee ?? null,
        created_by: source === 'manual' ? db.profile.id : null,
        created_at: new Date().toISOString(),
      };

      db.payments.push(p);
      const prevStatus = existing.status;
      const recalculated = recalcDemoInvoicePaymentState(db, existing.id);

      appendDemoEvent(
        db,
        existing.id,
        'payment_recorded',
        source === 'manual' ? db.profile.id : null,
        {
          payment_id: p.id,
          amount: p.amount,
          method: p.method,
          source: p.source,
        }
      );

      if (recalculated && recalculated.status === 'paid' && prevStatus !== 'paid') {
        appendDemoEvent(db, existing.id, 'paid', null, { total: recalculated.total });
      }

      return p;
    });

    const invoice = await getInvoiceById(existing.id);
    if (!invoice) throw new Error('Failed to reload invoice after payment');
    return { payment, invoice };
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const { data: insertedPay, error } = await supabase
    .from('payments')
    .insert({
      business_id: ctx.business.id,
      invoice_id: existing.id,
      payment_link_id: input.payment_link_id ?? null,
      amount: Math.round(input.amount),
      currency: existing.currency,
      method: input.method,
      source,
      paid_at: paidAt,
      reference: input.reference?.trim() || null,
      notes: input.notes?.trim() || null,
      provider_fee: input.provider_fee ?? null,
      created_by: source === 'manual' ? ctx.profile.id : null,
    })
    .select('*')
    .single();

  if (error || !insertedPay) {
    throw new Error(error?.message ?? 'Failed to record payment');
  }

  const payment = normalizePaymentRow(insertedPay as Record<string, unknown>);

  await supabase.from('invoice_events').insert({
    business_id: ctx.business.id,
    invoice_id: existing.id,
    type: 'payment_recorded',
    actor_id: source === 'manual' ? ctx.profile.id : null,
    metadata: {
      payment_id: payment.id,
      amount: payment.amount,
      method: payment.method,
      source: payment.source,
    },
  });

  const invoice = await getInvoiceById(existing.id);
  if (!invoice) throw new Error('Failed to reload invoice after payment');

  if (invoice.status === 'paid' && existing.status !== 'paid') {
    await supabase.from('invoice_events').insert({
      business_id: ctx.business.id,
      invoice_id: existing.id,
      type: 'paid',
      actor_id: null,
      metadata: { total: invoice.total },
    });
  }

  return { payment, invoice };
}

export async function deletePayment(
  paymentId: string
): Promise<InvoiceWithRelations> {
  if (isDemoMode()) {
    const invoiceId = mutateDemoStore((db) => {
      const idx = db.payments.findIndex((p) => p.id === paymentId);
      if (idx === -1) throw new Error('Payment not found');
      const [removed] = db.payments.splice(idx, 1);

      recalcDemoInvoicePaymentState(db, removed.invoice_id);
      appendDemoEvent(db, removed.invoice_id, 'payment_deleted', db.profile.id, {
        payment_id: removed.id,
        amount: removed.amount,
      });

      return removed.invoice_id;
    });

    const invoice = await getInvoiceById(invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    return invoice;
  }

  const ctx = await getActiveContext();
  const supabase = await createSupabaseServerClient();

  const { data: existingPay } = await supabase
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .eq('business_id', ctx.business.id)
    .maybeSingle();

  if (!existingPay) throw new Error('Payment not found');

  const invoiceId = String(existingPay.invoice_id);
  const { error } = await supabase
    .from('payments')
    .delete()
    .eq('id', paymentId)
    .eq('business_id', ctx.business.id);

  if (error) throw new Error(error.message);

  await supabase.from('invoice_events').insert({
    business_id: ctx.business.id,
    invoice_id: invoiceId,
    type: 'payment_deleted',
    actor_id: ctx.profile.id,
    metadata: { payment_id: paymentId, amount: toNumber(existingPay.amount) },
  });

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) throw new Error('Invoice not found');
  return invoice;
}

export async function getOrCreatePaymentLink(
  input: GetOrCreatePaymentLinkInput
): Promise<PaymentLink> {
  const now = new Date();

  if (isDemoMode()) {
    const db = readDemoStore();
    const rawInv = db.invoices.find((i) => i.id === input.invoice_id);
    if (!rawInv) throw new Error('Invoice not found');
    const invoice = hydrateDemoInvoice(db, rawInv);

    if (
      invoice.status === 'draft' ||
      invoice.status === 'paid' ||
      invoice.status === 'void' ||
      invoice.amount_due <= 0
    ) {
      throw new Error('Invoice is not payable');
    }

    const reusable = db.payment_links.find(
      (link) =>
        link.invoice_id === invoice.id &&
        link.provider === input.provider &&
        link.status === 'pending' &&
        link.amount === invoice.amount_due &&
        new Date(link.expires_at).getTime() > now.getTime()
    );
    if (reusable) return reusable;

    const externalId = `tgh_${invoice.id.replace(/-/g, '').slice(0, 12)}_${crypto.randomBytes(4).toString('hex')}`;
    const remote = await input.createRemoteLink({
      invoice,
      externalId,
      amount: invoice.amount_due,
      currency: invoice.currency,
    });

    return mutateDemoStore((draft) => {
      draft.payment_links.forEach((l) => {
        if (l.invoice_id === invoice.id && l.status === 'pending') {
          l.status = 'expired';
        }
      });

      const created: PaymentLink = {
        id: crypto.randomUUID(),
        invoice_id: invoice.id,
        provider: input.provider,
        external_id: remote.externalId || externalId,
        provider_ref: remote.providerRef ?? null,
        url: remote.url,
        amount: invoice.amount_due,
        currency: invoice.currency,
        status: 'pending',
        expires_at: remote.expiresAt.toISOString(),
        created_at: new Date().toISOString(),
      };
      draft.payment_links.unshift(created);
      return created;
    });
  }

  const admin = createSupabaseAdminClient();
  const { data: invRow } = await admin
    .from('invoices')
    .select('*')
    .eq('id', input.invoice_id)
    .maybeSingle();

  if (!invRow) throw new Error('Invoice not found');

  const { data: bizRow } = await admin
    .from('businesses')
    .select('*')
    .eq('id', invRow.business_id)
    .single();
  if (!bizRow) throw new Error('Business not found');

  const [invoice] = await hydrateSupabaseInvoices(
    admin,
    [invRow as Record<string, unknown>],
    normalizeBusinessRow(bizRow as Record<string, unknown>)
  );

  if (
    !invoice ||
    invoice.status === 'draft' ||
    invoice.status === 'paid' ||
    invoice.status === 'void' ||
    invoice.amount_due <= 0
  ) {
    throw new Error('Invoice is not payable');
  }

  const reusable = invoice.payment_links.find(
    (link) =>
      link.provider === input.provider &&
      link.status === 'pending' &&
      link.amount === invoice.amount_due &&
      new Date(link.expires_at).getTime() > now.getTime()
  );
  if (reusable) return reusable;

  await admin
    .from('payment_links')
    .update({ status: 'expired' })
    .eq('invoice_id', invoice.id)
    .eq('status', 'pending');

  const externalId = `tgh_${invoice.id.replace(/-/g, '').slice(0, 12)}_${crypto.randomBytes(4).toString('hex')}`;
  const remote = await input.createRemoteLink({
    invoice,
    externalId,
    amount: invoice.amount_due,
    currency: invoice.currency,
  });

  const { data: insertedLink, error } = await admin
    .from('payment_links')
    .insert({
      invoice_id: invoice.id,
      provider: input.provider,
      external_id: remote.externalId || externalId,
      provider_ref: remote.providerRef ?? null,
      url: remote.url,
      amount: invoice.amount_due,
      currency: invoice.currency,
      status: 'pending',
      expires_at: remote.expiresAt.toISOString(),
    })
    .select('*')
    .single();

  if (error || !insertedLink) {
    throw new Error(error?.message ?? 'Failed to store payment link');
  }

  return normalizePaymentLinkRow(insertedLink as Record<string, unknown>);
}

export async function recordWebhookEvent(
  input: RecordWebhookEventInput
): Promise<{ inserted: boolean; event: PaymentEvent | null }> {
  if (isDemoMode()) {
    return mutateDemoStore((db) => {
      const existing = db.payment_events.find(
        (ev) => ev.provider === input.provider && ev.event_id === input.event_id
      );
      if (existing) {
        return { inserted: false, event: existing };
      }
      const created: PaymentEvent = {
        id: crypto.randomUUID(),
        provider: input.provider,
        event_id: input.event_id,
        event_type: input.event_type,
        payload: input.payload,
        processed_at: null,
        error: null,
        received_at: new Date().toISOString(),
      };
      db.payment_events.push(created);
      return { inserted: true, event: created };
    });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('payment_events')
    .insert({
      provider: input.provider,
      event_id: input.event_id,
      event_type: input.event_type,
      payload: input.payload,
    })
    .select('*')
    .single();

  if (error) {
    // Postgres unique violation 23505 -> idempotent duplicate delivery
    if (error.code === '23505') {
      const { data: existing } = await admin
        .from('payment_events')
        .select('*')
        .eq('provider', input.provider)
        .eq('event_id', input.event_id)
        .maybeSingle();
      return { inserted: false, event: (existing as PaymentEvent | null) ?? null };
    }
    throw new Error(error.message);
  }

  return { inserted: true, event: data as PaymentEvent };
}

export async function applyOnlinePayment(
  input: ApplyOnlinePaymentInput
): Promise<{
  applied: boolean;
  paymentId: string | null;
  invoice: InvoiceWithRelations | null;
}> {
  const paidAt = input.paid_at ?? new Date().toISOString();

  if (isDemoMode()) {
    const result = mutateDemoStore((db) => {
      const link = db.payment_links.find((l) => l.external_id === input.external_id);
      if (!link) {
        if (input.webhook_event_id) {
          const ev = db.payment_events.find(
            (e) => e.provider === input.provider && e.event_id === input.webhook_event_id
          );
          if (ev) {
            ev.processed_at = new Date().toISOString();
            ev.error = `ignored: unknown payment link ${input.external_id}`;
          }
        }
        return { applied: false, paymentId: null, invoice: null };
      }
      if (link.status === 'paid') {
        const inv = db.invoices.find((i) => i.id === link.invoice_id);
        return {
          applied: false,
          paymentId: null,
          invoice: inv ? hydrateDemoInvoice(db, inv) : null,
        };
      }
      if (link.currency !== input.currency) {
        throw new Error('Currency mismatch');
      }

      const invoice = db.invoices.find((i) => i.id === link.invoice_id);
      if (!invoice) throw new Error('Invoice not found for payment link');

      const prevStatus = invoice.status;
      const paymentId = crypto.randomUUID();
      const payment: Payment = {
        id: paymentId,
        business_id: invoice.business_id,
        invoice_id: invoice.id,
        payment_link_id: link.id,
        amount: Math.round(input.amount),
        currency: input.currency,
        method: input.method,
        source: input.provider,
        paid_at: paidAt,
        reference: input.reference ?? link.provider_ref ?? link.external_id,
        notes: `Paid online via ${input.provider === 'xendit' ? 'Xendit' : 'Stripe'}`,
        provider_fee: null,
        created_by: null,
        created_at: new Date().toISOString(),
      };

      db.payments.push(payment);
      link.status = 'paid';

      const updatedInv = recalcDemoInvoicePaymentState(db, invoice.id);
      appendDemoEvent(db, invoice.id, 'payment_recorded', null, {
        payment_id: paymentId,
        provider: input.provider,
        amount: payment.amount,
      });

      if (updatedInv && updatedInv.status === 'paid' && prevStatus !== 'paid') {
        appendDemoEvent(db, invoice.id, 'paid', null, { total: updatedInv.total });
      }

      if (input.webhook_event_id) {
        const ev = db.payment_events.find(
          (e) => e.provider === input.provider && e.event_id === input.webhook_event_id
        );
        if (ev) ev.processed_at = new Date().toISOString();
      }

      return {
        applied: true,
        paymentId,
        invoice: updatedInv ? hydrateDemoInvoice(db, updatedInv) : null,
      };
    });

    return result;
  }

  const admin = createSupabaseAdminClient();
  const { data: paymentId, error } = await admin.rpc('apply_online_payment', {
    p_provider: input.provider,
    p_external_id: input.external_id,
    p_amount: Math.round(input.amount),
    p_currency: input.currency,
    p_method: input.method,
    p_reference: input.reference ?? null,
    p_paid_at: paidAt,
  });

  if (error) {
    const isUnknownLink = /unknown payment link/i.test(error.message ?? '');
    if (input.webhook_event_id) {
      await admin
        .from('payment_events')
        .update({
          processed_at: isUnknownLink ? new Date().toISOString() : null,
          error: isUnknownLink ? `ignored: ${error.message}` : error.message,
        })
        .eq('provider', input.provider)
        .eq('event_id', input.webhook_event_id);
    }
    if (isUnknownLink) {
      return { applied: false, paymentId: null, invoice: null };
    }
    throw new Error(error.message);
  }

  if (input.webhook_event_id) {
    await admin
      .from('payment_events')
      .update({ processed_at: new Date().toISOString(), error: null })
      .eq('provider', input.provider)
      .eq('event_id', input.webhook_event_id);
  }

  const { data: linkRow } = await admin
    .from('payment_links')
    .select('invoice_id')
    .eq('external_id', input.external_id)
    .maybeSingle();

  let invoice: InvoiceWithRelations | null = null;
  if (linkRow?.invoice_id) {
    const { data: invRow } = await admin
      .from('invoices')
      .select('*')
      .eq('id', linkRow.invoice_id)
      .maybeSingle();
    if (invRow) {
      const { data: bizRow } = await admin
        .from('businesses')
        .select('*')
        .eq('id', invRow.business_id)
        .single();
      if (bizRow) {
        const [hydrated] = await hydrateSupabaseInvoices(
          admin,
          [invRow as Record<string, unknown>],
          normalizeBusinessRow(bizRow as Record<string, unknown>)
        );
        invoice = hydrated ?? null;
      }
    }
  }

  return {
    applied: Boolean(paymentId),
    paymentId: paymentId ? String(paymentId) : null,
    invoice,
  };
}

// ---------------------------------------------------------------------------
// 5. Cron, Dashboard Summary, Monthly Revenue & Sample Token
// ---------------------------------------------------------------------------

export async function markOverdueInvoices(): Promise<{ count: number }> {
  if (isDemoMode()) {
    const count = mutateDemoStore((db) => {
      let updatedCount = 0;
      const nowIso = new Date().toISOString();
      for (const inv of db.invoices) {
        if (
          (inv.status === 'sent' || inv.status === 'viewed' || inv.status === 'partially_paid') &&
          !inv.is_overdue &&
          isInvoiceOverdue({ status: inv.status, due_date: inv.due_date })
        ) {
          inv.is_overdue = true;
          inv.updated_at = nowIso;
          appendDemoEvent(db, inv.id, 'overdue', null, { due_date: inv.due_date });
          updatedCount += 1;
        }
      }
      return updatedCount;
    });

    return { count };
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.rpc('mark_overdue_invoices');
  if (error) {
    throw new Error(error.message);
  }

  return { count: toNumber(data) };
}

export async function getDashboardSummary(
  currency?: CurrencyCode
): Promise<DashboardSummary> {
  const recentTwoMonths = getRecentJakartaMonths(2);
  const lastMonthYm = recentTwoMonths[0].ym;
  const thisMonthYm = recentTwoMonths[1].ym;
  const ninetyDaysAgoMs = Date.now() - 90 * 24 * 60 * 60 * 1000;

  let targetCurrency: CurrencyCode;
  let allInvoices: Invoice[];
  let allPayments: Payment[];

  if (isDemoMode()) {
    const db = readDemoStore();
    targetCurrency = currency ?? db.business.default_currency;
    allInvoices = db.invoices;
    allPayments = db.payments;
  } else {
    const [ctx, supabase] = await Promise.all([
      getActiveContext(),
      createSupabaseServerClient(),
    ]);
    targetCurrency = currency ?? ctx.business.default_currency;

    const [invRes, payRes] = await Promise.all([
      supabase
        .from('invoices')
        .select('*')
        .eq('business_id', ctx.business.id),
      supabase
        .from('payments')
        .select('*')
        .eq('business_id', ctx.business.id),
    ]);

    allInvoices = (invRes.data ?? []).map((r) =>
      normalizeInvoiceRow(r as Record<string, unknown>)
    );
    allPayments = (payRes.data ?? []).map((r) =>
      normalizePaymentRow(r as Record<string, unknown>)
    );
  }

  let outstanding = 0;
  let overdue = 0;
  let openCount = 0;
  let overdueCount = 0;

  const otherMap = new Map<CurrencyCode, { outstanding: number; overdue: number }>();
  const daysToPayList: number[] = [];

  for (const inv of allInvoices) {
    const isOpen =
      inv.status === 'sent' || inv.status === 'viewed' || inv.status === 'partially_paid';
    const isOverdueNow = isInvoiceOverdue({
      status: inv.status,
      due_date: inv.due_date,
    });

    if (inv.currency === targetCurrency) {
      if (isOpen) {
        openCount += 1;
        if (isOverdueNow) {
          overdue += inv.amount_due;
          overdueCount += 1;
        } else {
          outstanding += inv.amount_due;
        }
      }
    } else if (isOpen && inv.amount_due > 0) {
      const bucket = otherMap.get(inv.currency) ?? { outstanding: 0, overdue: 0 };
      if (isOverdueNow) {
        bucket.overdue += inv.amount_due;
      } else {
        bucket.outstanding += inv.amount_due;
      }
      otherMap.set(inv.currency, bucket);
    }

    if (
      inv.status === 'paid' &&
      inv.sent_at &&
      inv.paid_at &&
      new Date(inv.paid_at).getTime() >= ninetyDaysAgoMs
    ) {
      const days =
        (new Date(inv.paid_at).getTime() - new Date(inv.sent_at).getTime()) /
        (1000 * 60 * 60 * 24);
      if (days >= 0) {
        daysToPayList.push(days);
      }
    }
  }

  let paidThisMonth = 0;
  let paidLastMonth = 0;
  for (const p of allPayments) {
    if (p.currency !== targetCurrency) continue;
    const ym = getJakartaYearMonth(p.paid_at);
    if (ym === thisMonthYm) {
      paidThisMonth += p.amount;
    } else if (ym === lastMonthYm) {
      paidLastMonth += p.amount;
    }
  }

  const avgDaysToPay =
    daysToPayList.length > 0
      ? Math.round(
          (daysToPayList.reduce((sum, d) => sum + d, 0) / daysToPayList.length) * 10
        ) / 10
      : null;

  return {
    currency: targetCurrency,
    outstanding,
    overdue,
    paid_this_month: paidThisMonth,
    paid_last_month: paidLastMonth,
    avg_days_to_pay: avgDaysToPay,
    open_count: openCount,
    overdue_count: overdueCount,
    other_currencies: Array.from(otherMap.entries()).map(([curr, vals]) => ({
      currency: curr,
      outstanding: vals.outstanding,
      overdue: vals.overdue,
    })),
  };
}

export async function getMonthlyRevenue(
  currency?: CurrencyCode,
  months = 6
): Promise<MonthlyRevenuePoint[]> {
  const buckets = getRecentJakartaMonths(Math.max(1, months));
  const totalsByYm = new Map<string, number>(buckets.map((b) => [b.ym, 0]));

  if (isDemoMode()) {
    const db = readDemoStore();
    const targetCurrency = currency ?? db.business.default_currency;
    for (const p of db.payments) {
      if (p.currency !== targetCurrency) continue;
      const ym = getJakartaYearMonth(p.paid_at);
      if (totalsByYm.has(ym)) {
        totalsByYm.set(ym, (totalsByYm.get(ym) ?? 0) + p.amount);
      }
    }
  } else {
    const [ctx, supabase] = await Promise.all([
      getActiveContext(),
      createSupabaseServerClient(),
    ]);
    const targetCurrency = currency ?? ctx.business.default_currency;

    const { data, error } = await supabase.rpc('get_monthly_revenue', {
      b: ctx.business.id,
      p_currency: targetCurrency,
      p_months: Math.max(1, months),
    });

    if (!error && Array.isArray(data)) {
      for (const row of data as Array<{ month: string; amount: number | string }>) {
        const ym = String(row.month).slice(0, 7);
        if (totalsByYm.has(ym)) {
          totalsByYm.set(ym, toNumber(row.amount));
        }
      }
    }
  }

  return buckets.map((b) => ({
    month: b.month,
    label: b.label,
    amount: totalsByYm.get(b.ym) ?? 0,
  }));
}

export interface DailyRevenueMetricPoint {
  date: string; // YYYY-MM-DD (Asia/Jakarta)
  parts: [number, number, number]; // [online, bankTransfer, cashAndOther] in major currency units
}

export interface DailyRevenueMetricEvent {
  date: string; // YYYY-MM-DD
  label: string;
}

export interface DailyRevenueMetrics {
  currency: CurrencyCode;
  data: DailyRevenueMetricPoint[];
  events: DailyRevenueMetricEvent[];
}

function getJakartaYmd(isoDateOrTimestamp: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDateOrTimestamp)) {
    return isoDateOrTimestamp;
  }
  const dt = new Date(isoDateOrTimestamp);
  if (Number.isNaN(dt.getTime())) return getTodayJakarta();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dt);
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function classifyPaymentSegment(
  method: PaymentMethod,
  source: PaymentSource
): 0 | 1 | 2 {
  if (
    source === 'xendit' ||
    source === 'stripe' ||
    method === 'qris' ||
    method === 'virtual_account' ||
    method === 'ewallet' ||
    method === 'card'
  ) {
    return 0; // Online (QRIS / VA / E-wallet / Card)
  }
  if (method === 'bank_transfer') {
    return 1; // Bank transfer
  }
  return 2; // Cash & other
}

export async function getDailyRevenueMetrics(
  currency?: CurrencyCode,
  days = 180
): Promise<DailyRevenueMetrics> {
  const safeDays = Math.max(14, Math.min(366, days));
  const today = getTodayJakarta();
  const startYmd = addDaysToYmd(today, -(safeDays - 1));

  const buckets = new Map<string, [number, number, number]>();
  const orderedDates: string[] = [];
  for (let i = safeDays - 1; i >= 0; i--) {
    const ymd = addDaysToYmd(today, -i);
    orderedDates.push(ymd);
    buckets.set(ymd, [0, 0, 0]);
  }

  const eventLabelsByDay = new Map<string, string[]>();
  let targetCurrency: CurrencyCode = currency ?? 'IDR';

  if (isDemoMode()) {
    const db = readDemoStore();
    targetCurrency = currency ?? db.business.default_currency;
    const divisor = 10 ** getCurrencyExponent(targetCurrency);
    const invNumberById = new Map(db.invoices.map((inv) => [inv.id, inv.number]));

    for (const p of db.payments) {
      if (p.currency !== targetCurrency) continue;
      const ymd = getJakartaYmd(p.paid_at);
      const bucket = buckets.get(ymd);
      if (!bucket) continue;
      const seg = classifyPaymentSegment(p.method, p.source);
      bucket[seg] += p.amount / divisor;

      const invNum = invNumberById.get(p.invoice_id);
      if (invNum) {
        const list = eventLabelsByDay.get(ymd) ?? [];
        if (!list.includes(invNum)) list.push(invNum);
        eventLabelsByDay.set(ymd, list);
      }
    }
  } else {
    const [ctx, supabase] = await Promise.all([
      getActiveContext(),
      createSupabaseServerClient(),
    ]);
    targetCurrency = currency ?? ctx.business.default_currency;
    const divisor = 10 ** getCurrencyExponent(targetCurrency);

    // Pull a 1-day buffer before startYmd in UTC so Asia/Jakarta (+07:00) boundaries never clip
    const startUtcIso = `${addDaysToYmd(startYmd, -1)}T00:00:00.000Z`;
    const { data, error } = await supabase
      .from('payments')
      .select('amount, currency, method, source, paid_at, invoice_id, invoices(number)')
      .eq('business_id', ctx.business.id)
      .eq('currency', targetCurrency)
      .gte('paid_at', startUtcIso)
      .order('paid_at', { ascending: true });

    if (!error && Array.isArray(data)) {
      for (const raw of data as Array<Record<string, unknown>>) {
        const paidAt = String(raw.paid_at ?? '');
        const ymd = getJakartaYmd(paidAt);
        const bucket = buckets.get(ymd);
        if (!bucket) continue;

        const amountMinor = toNumber(raw.amount);
        if (amountMinor <= 0) continue;

        const method = (raw.method ?? 'other') as PaymentMethod;
        const source = (raw.source ?? 'manual') as PaymentSource;
        const seg = classifyPaymentSegment(method, source);
        bucket[seg] += amountMinor / divisor;

        const invRel = raw.invoices as
          | { number?: string }
          | Array<{ number?: string }>
          | null
          | undefined;
        const invNum = Array.isArray(invRel)
          ? invRel[0]?.number
          : invRel?.number;
        if (invNum) {
          const list = eventLabelsByDay.get(ymd) ?? [];
          if (!list.includes(invNum)) list.push(invNum);
          eventLabelsByDay.set(ymd, list);
        }
      }
    }
  }

  const metricData: DailyRevenueMetricPoint[] = orderedDates.map((date) => {
    const [a, b, c] = buckets.get(date) ?? [0, 0, 0];
    return {
      date,
      parts: [
        Math.round(a * 100) / 100,
        Math.round(b * 100) / 100,
        Math.round(c * 100) / 100,
      ],
    };
  });

  const events: DailyRevenueMetricEvent[] = [];
  for (const [date, numbers] of eventLabelsByDay.entries()) {
    if (numbers.length === 1) {
      events.push({ date, label: numbers[0] });
    } else if (numbers.length > 1) {
      events.push({ date, label: `${numbers.length} invoices` });
    }
  }

  return {
    currency: targetCurrency,
    data: metricData,
    events,
  };
}

export function getSampleDemoInvoice(): InvoiceWithRelations | null {
  const db = readDemoStore();
  const inv =
    db.invoices.find((i) => i.public_token === DEMO_SAMPLE_PUBLIC_TOKEN) ??
    db.invoices.find((i) => i.status !== 'draft') ??
    null;
  if (!inv) return null;
  return hydrateDemoInvoice(db, inv);
}

export async function getSamplePublicToken(): Promise<string> {
  if (isDemoMode()) {
    const db = readDemoStore();
    const signature = db.invoices.find(
      (i) => i.public_token === DEMO_SAMPLE_PUBLIC_TOKEN && i.status !== 'draft'
    );
    if (signature) return signature.public_token;

    const fallback = db.invoices.find((i) => i.status !== 'draft');
    return fallback?.public_token ?? DEMO_SAMPLE_PUBLIC_TOKEN;
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from('invoices')
      .select('public_token')
      .neq('status', 'draft')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data?.public_token) {
      return String(data.public_token);
    }
  } catch {
    // Fall back to default sample token
  }

  return DEMO_SAMPLE_PUBLIC_TOKEN;
}
