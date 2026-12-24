export type Locale = 'en' | 'id';
export type CurrencyCode = 'IDR' | 'USD' | 'SGD' | 'EUR' | 'AUD';

export type InvoiceStatus =
  | 'draft'
  | 'sent'
  | 'viewed'
  | 'partially_paid'
  | 'paid'
  | 'void';

export type DisplayInvoiceStatus = InvoiceStatus | 'overdue';

export type DiscountType = 'none' | 'percent' | 'fixed';

export type PaymentMethod =
  | 'bank_transfer'
  | 'cash'
  | 'qris'
  | 'virtual_account'
  | 'ewallet'
  | 'card'
  | 'other';

export type PaymentSource = 'manual' | 'xendit' | 'stripe';
export type PaymentProviderName = 'xendit' | 'stripe';
export type LinkStatus = 'pending' | 'paid' | 'expired' | 'failed';
export type EmailType =
  | 'invoice_sent'
  | 'invoice_reminder'
  | 'invoice_paid_owner'
  | 'payment_receipt';

export type InvoiceEventType =
  | 'created'
  | 'updated'
  | 'sent'
  | 'reminder_sent'
  | 'viewed'
  | 'payment_recorded'
  | 'payment_deleted'
  | 'paid'
  | 'overdue'
  | 'voided'
  | 'link_regenerated'
  | 'duplicated';

export interface Currency {
  code: CurrencyCode;
  exponent: number;
  symbol: string;
  name: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  locale: Locale;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  legal_name: string | null;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  country: string;
  npwp: string | null;
  logo_path: string | null;
  default_currency: CurrencyCode;
  payment_terms_days: number;
  invoice_prefix: string;
  next_invoice_seq: number;
  default_notes: string | null;
  default_terms: string | null;
  online_payments_enabled: boolean;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BankAccount {
  id: string;
  business_id: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  is_default: boolean;
  created_at: string;
}

export interface TaxRate {
  id: string;
  business_id: string;
  name: string;
  rate: number; // percent e.g. 11, 2
  is_withholding: boolean;
  is_default: boolean;
  archived_at: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  business_id: string;
  name: string;
  company: string | null;
  email: string | null;
  cc_emails: string[];
  phone: string | null;
  address: string | null;
  npwp: string | null;
  currency: CurrencyCode | null;
  locale: Locale;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientWithTotals extends Client {
  invoice_count: number;
  total_billed: number;
  total_paid: number;
  total_outstanding: number;
  display_currency: CurrencyCode;
}

export interface BusinessSnapshot {
  name: string;
  legal_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  npwp?: string | null;
  logo_path?: string | null;
  bank?: {
    bank_name: string;
    account_name: string;
    account_number: string;
  } | null;
}

export interface ClientSnapshot {
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  npwp?: string | null;
}

export interface Invoice {
  id: string;
  business_id: string;
  client_id: string;
  number: string;
  status: InvoiceStatus;
  is_overdue: boolean;
  issue_date: string; // YYYY-MM-DD
  due_date: string; // YYYY-MM-DD
  currency: CurrencyCode;
  locale: Locale;
  discount_type: DiscountType;
  discount_value: number; // percent * 1000 or minor units
  subtotal: number; // integer minor units
  discount_total: number;
  tax_total: number; // additive - withholding
  total: number;
  amount_paid: number;
  amount_due: number;
  notes: string | null;
  terms: string | null;
  bank_account_id: string | null;
  public_token: string;
  client_snapshot: ClientSnapshot | null;
  business_snapshot: BusinessSnapshot | null;
  sent_at: string | null;
  viewed_at: string | null;
  paid_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  last_reminded_at: string | null;
  pdf_path: string | null;
  pdf_generated_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  position: number;
  description: string;
  quantity: number;
  unit: string | null;
  unit_price: number; // integer minor units
  amount: number; // integer minor units
}

export interface InvoiceTax {
  id: string;
  invoice_id: string;
  tax_rate_id: string | null;
  name: string;
  rate: number; // percent e.g. 11
  is_withholding: boolean;
  amount: number; // positive magnitude in minor units
}

export interface PaymentLink {
  id: string;
  invoice_id: string;
  provider: PaymentProviderName;
  external_id: string;
  provider_ref: string | null;
  url: string;
  amount: number;
  currency: CurrencyCode;
  status: LinkStatus;
  expires_at: string;
  created_at: string;
}

export interface Payment {
  id: string;
  business_id: string;
  invoice_id: string;
  payment_link_id: string | null;
  amount: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  source: PaymentSource;
  paid_at: string;
  reference: string | null;
  notes: string | null;
  provider_fee: number | null;
  created_by: string | null;
  created_at: string;
}

export interface PaymentEvent {
  id: string;
  provider: PaymentProviderName;
  event_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  processed_at: string | null;
  error: string | null;
  received_at: string;
}

export interface InvoiceEvent {
  id: string;
  business_id: string;
  invoice_id: string;
  type: InvoiceEventType;
  actor_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface EmailLog {
  id: string;
  business_id: string;
  invoice_id: string | null;
  type: EmailType;
  to_email: string;
  cc_emails: string[];
  subject: string;
  provider_message_id: string | null;
  status: 'queued' | 'sent' | 'delivered' | 'bounced' | 'failed';
  error: string | null;
  created_at: string;
}

export interface InvoiceWithRelations extends Invoice {
  client: Client;
  business: Business;
  bank_account: BankAccount | null;
  items: InvoiceItem[];
  taxes: InvoiceTax[];
  payments: Payment[];
  payment_links: PaymentLink[];
  events: InvoiceEvent[];
}

export interface DashboardSummary {
  currency: CurrencyCode;
  outstanding: number;
  overdue: number;
  paid_this_month: number;
  paid_last_month: number;
  avg_days_to_pay: number | null;
  open_count: number;
  overdue_count: number;
  other_currencies: Array<{
    currency: CurrencyCode;
    outstanding: number;
    overdue: number;
  }>;
}

export interface MonthlyRevenuePoint {
  month: string; // YYYY-MM-01
  label: string; // e.g. Jul, Aug
  amount: number;
}
