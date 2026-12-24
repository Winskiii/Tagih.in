import { z } from 'zod';

export const currencyCodeSchema = z.enum(['IDR', 'USD', 'SGD', 'EUR', 'AUD']);
export const localeSchema = z.enum(['en', 'id']);
export const discountTypeSchema = z.enum(['none', 'percent', 'fixed']);
export const invoiceStatusSchema = z.enum([
  'draft',
  'sent',
  'viewed',
  'partially_paid',
  'paid',
  'void',
]);
export const paymentMethodSchema = z.enum([
  'bank_transfer',
  'cash',
  'qris',
  'virtual_account',
  'ewallet',
  'card',
  'other',
]);

const optionalTrimmedString = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v));

const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((v) => !v || z.string().email().safeParse(v).success, {
    message: 'Enter a valid email address',
  })
  .transform((v) => (v === '' ? null : v));

const npwpRegex = /^[0-9.\-]{15,20}$/;

const optionalNpwpSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((v) => !v || npwpRegex.test(v), {
    message: 'NPWP must be 15–20 digits, dots, or hyphens',
  })
  .transform((v) => (v === '' ? null : v));

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

export const businessProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Business name is required')
    .max(120, 'Business name is too long'),
  legal_name: optionalTrimmedString(160),
  email: optionalEmailSchema,
  phone: optionalTrimmedString(40),
  address_line1: optionalTrimmedString(200),
  address_line2: optionalTrimmedString(200),
  city: optionalTrimmedString(100),
  province: optionalTrimmedString(100),
  postal_code: optionalTrimmedString(20),
  country: z.string().trim().length(2).default('ID'),
  npwp: optionalNpwpSchema,
  default_currency: currencyCodeSchema.default('IDR'),
  payment_terms_days: z.coerce
    .number()
    .int()
    .min(0, 'Payment terms cannot be negative')
    .max(365, 'Payment terms cannot exceed 365 days')
    .default(14),
  invoice_prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9\-]{1,10}$/,
      'Prefix must be 1–10 uppercase letters, digits, or hyphens',
    )
    .default('INV'),
  default_notes: optionalTrimmedString(2000),
  default_terms: optionalTrimmedString(2000),
  online_payments_enabled: z.boolean().default(true),
});

export const bankAccountSchema = z.object({
  bank_name: z
    .string()
    .trim()
    .min(1, 'Bank name is required')
    .max(100, 'Bank name is too long'),
  account_name: z
    .string()
    .trim()
    .min(1, 'Account holder name is required')
    .max(120, 'Account holder name is too long'),
  account_number: z
    .string()
    .trim()
    .min(1, 'Account number is required')
    .max(60, 'Account number is too long'),
  is_default: z.boolean().default(false),
});

export const onboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Business name is required')
    .max(120, 'Business name is too long'),
  legal_name: optionalTrimmedString(160),
  email: optionalEmailSchema,
  phone: optionalTrimmedString(40),
  address_line1: optionalTrimmedString(200),
  city: optionalTrimmedString(100),
  province: optionalTrimmedString(100),
  country: z.string().trim().length(2).default('ID'),
  npwp: optionalNpwpSchema,
  default_currency: currencyCodeSchema.default('IDR'),
  payment_terms_days: z.coerce.number().int().min(0).max(365).default(14),
  invoice_prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9\-]{1,10}$/, 'Invalid invoice prefix')
    .default('INV'),
  default_notes: optionalTrimmedString(2000),
  default_terms: optionalTrimmedString(2000),
  online_payments_enabled: z.boolean().default(true),
  bank_name: optionalTrimmedString(100),
  account_name: optionalTrimmedString(120),
  account_number: optionalTrimmedString(60),
  apply_default_ppn: z.boolean().optional().default(false),
});

export const taxRateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tax name is required')
    .max(80, 'Tax name is too long'),
  rate: z.coerce
    .number()
    .min(0, 'Rate must be at least 0%')
    .max(100, 'Rate cannot exceed 100%'),
  is_withholding: z.boolean().default(false),
  is_default: z.boolean().default(false),
});

export const clientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Client name is required')
    .max(160, 'Client name is too long'),
  company: optionalTrimmedString(160),
  email: optionalEmailSchema,
  cc_emails: z
    .array(z.string().trim().email('Invalid CC email address'))
    .default([]),
  phone: optionalTrimmedString(40),
  address: optionalTrimmedString(500),
  npwp: optionalNpwpSchema,
  currency: currencyCodeSchema.optional().nullable().default(null),
  locale: localeSchema.default('en'),
  notes: optionalTrimmedString(2000),
});

export const invoiceItemSchema = z.object({
  id: z.string().optional(),
  position: z.coerce.number().int().min(0).optional(),
  description: z
    .string()
    .trim()
    .min(1, 'Item description is required')
    .max(500, 'Description is too long'),
  quantity: z.coerce
    .number()
    .positive('Quantity must be greater than 0')
    .max(999_999_999, 'Quantity is too large'),
  unit: optionalTrimmedString(30),
  unit_price: z.coerce
    .number()
    .int('Unit price must be in integer minor units')
    .min(0, 'Unit price cannot be negative'),
});

export const invoiceTaxInputSchema = z.object({
  tax_rate_id: z.string().optional().nullable().default(null),
  name: z.string().trim().min(1, 'Tax name is required').max(80),
  rate: z.coerce.number().min(0).max(100),
  is_withholding: z.boolean().default(false),
});

export const invoiceInputSchema = z
  .object({
    client_id: z.string().trim().min(1, 'Client is required'),
    number: z.string().trim().min(1).max(40).optional(),
    issue_date: isoDateSchema,
    due_date: isoDateSchema,
    currency: currencyCodeSchema,
    locale: localeSchema.default('en'),
    discount_type: discountTypeSchema.default('none'),
    discount_value: z.coerce.number().int().min(0).default(0),
    notes: optionalTrimmedString(4000),
    terms: optionalTrimmedString(4000),
    bank_account_id: z.string().trim().optional().nullable().default(null),
    items: z
      .array(invoiceItemSchema)
      .min(1, 'Add at least one line item'),
    taxes: z.array(invoiceTaxInputSchema).default([]),
  })
  .refine((data) => data.due_date >= data.issue_date, {
    message: 'Due date must be on or after issue date',
    path: ['due_date'],
  })
  .refine(
    (data) =>
      data.discount_type !== 'percent' || data.discount_value <= 100000,
    {
      message: 'Percentage discount cannot exceed 100%',
      path: ['discount_value'],
    },
  );

export const sendInvoiceSchema = z.object({
  to_email: z.string().trim().email('Recipient email is required'),
  cc_emails: z
    .array(z.string().trim().email('Invalid CC email address'))
    .default([]),
  subject: z
    .string()
    .trim()
    .min(1, 'Subject is required')
    .max(200, 'Subject is too long'),
  message: optionalTrimmedString(5000),
  attach_pdf: z.boolean().default(true),
  is_reminder: z.boolean().default(false),
});

export const recordPaymentSchema = z.object({
  amount: z.coerce
    .number()
    .int('Payment amount must be in integer minor units')
    .positive('Payment amount must be greater than 0'),
  method: paymentMethodSchema,
  paid_at: z.string().trim().optional(),
  reference: optionalTrimmedString(120),
  notes: optionalTrimmedString(1000),
});

export const voidInvoiceSchema = z.object({
  reason: optionalTrimmedString(500),
});

export type BusinessProfileInput = z.infer<typeof businessProfileSchema>;
export type BankAccountInput = z.infer<typeof bankAccountSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type TaxRateInput = z.infer<typeof taxRateSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
export type InvoiceItemInput = z.infer<typeof invoiceItemSchema>;
export type InvoiceTaxInput = z.infer<typeof invoiceTaxInputSchema>;
export type InvoiceInput = z.infer<typeof invoiceInputSchema>;
export type SendInvoiceInput = z.infer<typeof sendInvoiceSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type VoidInvoiceInput = z.infer<typeof voidInvoiceSchema>;
