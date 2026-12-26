import { z } from 'zod';
import {
  isSafePublicToken,
  sanitizeSingleLine,
  stripUnsafeControlChars,
} from '@/lib/security';
import { isInvoiceOverdue } from '@/lib/totals';
import type {
  BankAccount,
  Business,
  BusinessSnapshot,
  Client,
  ClientSnapshot,
  CurrencyCode,
  DiscountType,
  InvoiceItem,
  InvoiceTax,
  InvoiceWithRelations,
  Locale,
} from '@/lib/types';

export const guestCurrencySchema = z.enum(['IDR', 'USD', 'SGD', 'EUR', 'AUD']);
export const guestLocaleSchema = z.enum(['en', 'id']);
export const guestDiscountTypeSchema = z.enum(['none', 'percent', 'fixed']);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, {
    message: 'Date must be a valid YYYY-MM-DD calendar date',
  });

const optionalSingleLineString = (maxLength: number) =>
  z
    .string()
    .optional()
    .nullable()
    .transform((v) => {
      if (v === null || v === undefined) return null;
      const cleaned = sanitizeSingleLine(v, maxLength + 1);
      return cleaned.length > 0 ? cleaned : null;
    })
    .refine((v) => v === null || v.length <= maxLength, {
      message: `Must be at most ${maxLength} characters`,
    });

const optionalMultilineString = (maxLength: number) =>
  z
    .string()
    .optional()
    .nullable()
    .transform((v) => {
      if (v === null || v === undefined) return null;
      const cleaned = stripUnsafeControlChars(v).trim();
      return cleaned.length > 0 ? cleaned : null;
    })
    .refine((v) => v === null || v.length <= maxLength, {
      message: `Must be at most ${maxLength} characters`,
    });

const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => {
    if (v === null || v === undefined) return null;
    const cleaned = sanitizeSingleLine(v, 320);
    return cleaned.length > 0 ? cleaned : null;
  })
  .refine((v) => v === null || z.string().email().safeParse(v).success, {
    message: 'Enter a valid email address',
  });

const guestBankObjectSchema = z.object({
  bank_name: z
    .string()
    .transform((v) => sanitizeSingleLine(v, 101))
    .refine((v) => v.length >= 1, { message: 'Bank name is required' })
    .refine((v) => v.length <= 100, { message: 'Bank name is too long' }),
  account_name: z
    .string()
    .transform((v) => sanitizeSingleLine(v, 121))
    .refine((v) => v.length >= 1, { message: 'Account holder name is required' })
    .refine((v) => v.length <= 120, { message: 'Account holder name is too long' }),
  account_number: z
    .string()
    .transform((v) => sanitizeSingleLine(v, 61))
    .refine((v) => v.length >= 1, { message: 'Account number is required' })
    .refine((v) => v.length <= 60, { message: 'Account number is too long' }),
});

export const guestBankSchema = z.preprocess((raw) => {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const bankName = typeof obj.bank_name === 'string' ? obj.bank_name.trim() : '';
    const accountName = typeof obj.account_name === 'string' ? obj.account_name.trim() : '';
    const accountNumber = typeof obj.account_number === 'string' ? obj.account_number.trim() : '';
    if (!bankName && !accountName && !accountNumber) {
      return null;
    }
  }
  return raw;
}, guestBankObjectSchema.nullable());

export const guestBusinessSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeSingleLine(v, 121))
    .refine((v) => v.length >= 1, { message: 'Business name is required' })
    .refine((v) => v.length <= 120, {
      message: 'Business name must be at most 120 characters',
    }),
  legal_name: optionalSingleLineString(160),
  email: optionalEmailSchema,
  phone: optionalSingleLineString(40),
  address: optionalMultilineString(500),
  npwp: optionalSingleLineString(40),
  bank: guestBankSchema.optional().default(null),
});

export const guestClientSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeSingleLine(v, 121))
    .refine((v) => v.length >= 1, { message: 'Client name is required' })
    .refine((v) => v.length <= 120, {
      message: 'Client name must be at most 120 characters',
    }),
  company: optionalSingleLineString(160),
  email: optionalEmailSchema,
  phone: optionalSingleLineString(40),
  address: optionalMultilineString(500),
  npwp: optionalSingleLineString(40),
});

export const guestInvoiceItemSchema = z.object({
  description: z
    .string()
    .transform((v) => stripUnsafeControlChars(v).trim())
    .refine((v) => v.length >= 1, { message: 'Item description is required' })
    .refine((v) => v.length <= 300, {
      message: 'Item description must be at most 300 characters',
    }),
  quantity: z.coerce
    .number()
    .finite('Quantity must be a valid number')
    .positive('Quantity must be greater than 0')
    .max(1_000_000, 'Quantity cannot exceed 1,000,000'),
  unit: optionalSingleLineString(30),
  unit_price: z.coerce
    .number()
    .int('Unit price must be an integer in minor units')
    .min(0, 'Unit price cannot be negative')
    .max(Number.MAX_SAFE_INTEGER, 'Unit price is too large'),
});

export const guestInvoiceTaxSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeSingleLine(v, 61))
    .refine((v) => v.length >= 1, { message: 'Tax name is required' })
    .refine((v) => v.length <= 60, {
      message: 'Tax name must be at most 60 characters',
    }),
  rate: z.coerce
    .number()
    .finite('Tax rate must be a valid number')
    .min(0, 'Tax rate must be at least 0%')
    .max(100, 'Tax rate cannot exceed 100%'),
  is_withholding: z.boolean().default(false),
});

export const guestInvoiceSchema = z
  .object({
    number: z
      .string()
      .transform((v) => sanitizeSingleLine(v, 41))
      .refine((v) => v.length >= 1, { message: 'Invoice number is required' })
      .refine((v) => v.length <= 40, {
        message: 'Invoice number must be at most 40 characters',
      }),
    issue_date: isoDateSchema,
    due_date: isoDateSchema,
    currency: guestCurrencySchema,
    locale: guestLocaleSchema.default('en'),
    discount_type: guestDiscountTypeSchema.default('none'),
    discount_value: z.coerce
      .number()
      .int('Discount value must be an integer')
      .min(0, 'Discount value cannot be negative')
      .max(Number.MAX_SAFE_INTEGER, 'Discount value is too large')
      .default(0),
    notes: optionalMultilineString(2000),
    terms: optionalMultilineString(2000),
    age_confirmed: z.literal(true, {
      errorMap: () => ({
        message:
          'You must confirm you are at least 18 years old (or have parental/guardian consent) and agree to the Terms and Privacy Policy',
      }),
    }),
    business: guestBusinessSchema,
    client: guestClientSchema,
    items: z
      .array(guestInvoiceItemSchema)
      .min(1, 'Add at least one line item')
      .max(50, 'Maximum 50 line items allowed'),
    taxes: z
      .array(guestInvoiceTaxSchema)
      .max(10, 'Maximum 10 tax lines allowed')
      .default([]),
  })
  .refine((data) => data.due_date >= data.issue_date, {
    message: 'Due date must be on or after issue date',
    path: ['due_date'],
  })
  .refine(
    (data) =>
      data.discount_type !== 'percent' || data.discount_value <= 100000,
    {
      message: 'Percentage discount cannot exceed 100% (100000)',
      path: ['discount_value'],
    }
  );

export const guestClaimSchema = z
  .object({
    public_token: z.string().trim().optional(),
    token: z.string().trim().optional(),
  })
  .transform((data) => ({
    public_token: (data.public_token || data.token || '').trim(),
  }))
  .refine((data) => isSafePublicToken(data.public_token), {
    message: 'Invalid guest invoice token',
    path: ['public_token'],
  });

export type GuestInvoiceBusinessInput = z.infer<typeof guestBusinessSchema>;
export type GuestInvoiceClientInput = z.infer<typeof guestClientSchema>;
export type GuestInvoiceItemInput = z.infer<typeof guestInvoiceItemSchema>;
export type GuestInvoiceTaxInput = z.infer<typeof guestInvoiceTaxSchema>;
export type GuestInvoiceInput = z.infer<typeof guestInvoiceSchema>;

export interface StoredGuestInvoiceItem {
  id?: string;
  position: number;
  description: string;
  quantity: number;
  unit: string | null;
  unit_price: number;
  amount: number;
}

export interface StoredGuestInvoiceTax {
  id?: string;
  name: string;
  rate: number;
  is_withholding: boolean;
  amount: number;
}

export interface GuestInvoiceRecord {
  id: string;
  public_token: string;
  number: string;
  issue_date: string;
  due_date: string;
  currency: CurrencyCode;
  locale: Locale;
  discount_type: DiscountType;
  discount_value: number;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  notes: string | null;
  terms: string | null;
  business_snapshot: BusinessSnapshot;
  client_snapshot: ClientSnapshot;
  items: StoredGuestInvoiceItem[];
  taxes: StoredGuestInvoiceTax[];
  age_confirmed: boolean;
  claimed_by_user_id: string | null;
  claimed_invoice_id: string | null;
  claimed_at: string | null;
  creator_ip_hash: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Pure mapper converting a stored guest_invoices record into the shared
 * InvoiceWithRelations shape consumed by InvoicePdfDocument & PublicInvoiceClient.
 */
export function guestInvoiceToInvoiceWithRelations(
  record: GuestInvoiceRecord
): InvoiceWithRelations {
  const issueDate = record.issue_date.slice(0, 10);
  const dueDate = record.due_date.slice(0, 10);
  const businessId = `guest-biz-${record.id}`;
  const clientId = `guest-client-${record.id}`;
  const bankAccountId = record.business_snapshot.bank
    ? `guest-bank-${record.id}`
    : null;

  const business: Business = {
    id: businessId,
    owner_id: record.claimed_by_user_id ?? `guest-owner-${record.id}`,
    name: record.business_snapshot.name,
    legal_name: record.business_snapshot.legal_name ?? null,
    email: record.business_snapshot.email ?? null,
    phone: record.business_snapshot.phone ?? null,
    address_line1: record.business_snapshot.address ?? null,
    address_line2: null,
    city: null,
    province: null,
    postal_code: null,
    country: 'ID',
    npwp: record.business_snapshot.npwp ?? null,
    logo_path: record.business_snapshot.logo_path ?? null,
    default_currency: record.currency,
    payment_terms_days: 14,
    invoice_prefix: 'INV',
    next_invoice_seq: 1,
    default_notes: record.notes,
    default_terms: record.terms,
    online_payments_enabled: false,
    onboarding_completed_at: record.created_at,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };

  const client: Client = {
    id: clientId,
    business_id: businessId,
    name: record.client_snapshot.name,
    company: record.client_snapshot.company ?? null,
    email: record.client_snapshot.email ?? null,
    cc_emails: [],
    phone: record.client_snapshot.phone ?? null,
    address: record.client_snapshot.address ?? null,
    npwp: record.client_snapshot.npwp ?? null,
    currency: record.currency,
    locale: record.locale,
    notes: null,
    archived_at: null,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };

  const bank_account: BankAccount | null = record.business_snapshot.bank
    ? {
        id: bankAccountId!,
        business_id: businessId,
        bank_name: record.business_snapshot.bank.bank_name,
        account_name: record.business_snapshot.bank.account_name,
        account_number: record.business_snapshot.bank.account_number,
        is_default: true,
        created_at: record.created_at,
      }
    : null;

  const items: InvoiceItem[] = record.items.map((item, idx) => ({
    id: item.id ?? `guest-item-${record.id}-${idx}`,
    invoice_id: record.id,
    position: typeof item.position === 'number' ? item.position : idx,
    description: item.description,
    quantity: Number(item.quantity),
    unit: item.unit ?? null,
    unit_price: Number(item.unit_price),
    amount: Number(item.amount),
  }));

  const taxes: InvoiceTax[] = record.taxes.map((tax, idx) => ({
    id: tax.id ?? `guest-tax-${record.id}-${idx}`,
    invoice_id: record.id,
    tax_rate_id: null,
    name: tax.name,
    rate: Number(tax.rate),
    is_withholding: Boolean(tax.is_withholding),
    amount: Number(tax.amount),
  }));

  const status = 'sent' as const;
  const total = Math.max(0, Number(record.total));

  return {
    id: record.id,
    business_id: businessId,
    client_id: clientId,
    number: record.number,
    status,
    is_overdue: isInvoiceOverdue({ status, due_date: dueDate }),
    issue_date: issueDate,
    due_date: dueDate,
    currency: record.currency,
    locale: record.locale,
    discount_type: record.discount_type,
    discount_value: Number(record.discount_value),
    subtotal: Number(record.subtotal),
    discount_total: Number(record.discount_total),
    tax_total: Number(record.tax_total),
    total,
    amount_paid: 0,
    amount_due: total,
    notes: record.notes,
    terms: record.terms,
    bank_account_id: bankAccountId,
    public_token: record.public_token,
    client_snapshot: record.client_snapshot,
    business_snapshot: record.business_snapshot,
    sent_at: record.created_at,
    viewed_at: null,
    paid_at: null,
    voided_at: null,
    void_reason: null,
    last_reminded_at: null,
    pdf_path: null,
    pdf_generated_at: null,
    created_by: null,
    created_at: record.created_at,
    updated_at: record.updated_at,
    client,
    business,
    bank_account,
    items,
    taxes,
    payments: [],
    payment_links: [],
    events: [],
  };
}
