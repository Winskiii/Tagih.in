'use server';

import { revalidatePath } from 'next/cache';
import {
  createBankAccount,
  createTaxRate,
  deleteBankAccount,
  deleteTaxRate,
  setDefaultBankAccount,
  toggleDefaultTaxRate,
  updateBusinessProfile,
} from '@/lib/data/repository';
import type {
  BankAccount,
  Business,
  CurrencyCode,
  Locale,
  TaxRate,
} from '@/lib/types';
import {
  bankAccountSchema,
  businessProfileSchema,
  localeSchema,
  taxRateSchema,
} from '@/lib/validation/schemas';

function revalidateSettingsPaths() {
  revalidatePath('/[locale]/app/settings', 'page');
  revalidatePath('/[locale]/app/dashboard', 'page');
  revalidatePath('/[locale]/app/invoices', 'page');
}

function normalizeOptionalText(
  value: string | null | undefined
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatActionError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message || fallback;
  if (msg.includes('businesses_npwp_check')) {
    return 'NPWP must be 15–20 digits, dots, or hyphens (or left blank).';
  }
  if (msg.includes('businesses_invoice_prefix_check')) {
    return 'Invoice prefix must be 1–10 uppercase letters, digits, or hyphens.';
  }
  if (msg.includes('businesses_payment_terms_days_check')) {
    return 'Payment terms must be between 0 and 365 days.';
  }
  if (msg.includes('bank_accounts_one_default')) {
    return 'Could not update default bank account. Please try again.';
  }
  return msg;
}

export async function updateBusinessProfileAction(input: {
  name: string;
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
}): Promise<{ ok: true; business: Business } | { ok: false; error: string }> {
  try {
    const normalizedInput = {
      name: input.name?.trim() ?? '',
      legal_name: normalizeOptionalText(input.legal_name),
      email: normalizeOptionalText(input.email),
      phone: normalizeOptionalText(input.phone),
      address_line1: normalizeOptionalText(input.address_line1),
      address_line2: normalizeOptionalText(input.address_line2),
      city: normalizeOptionalText(input.city),
      province: normalizeOptionalText(input.province),
      postal_code: normalizeOptionalText(input.postal_code),
      country: input.country?.trim().toUpperCase() || 'ID',
      npwp: normalizeOptionalText(input.npwp),
    };

    const parsed = businessProfileSchema
      .pick({
        name: true,
        legal_name: true,
        email: true,
        phone: true,
        address_line1: true,
        address_line2: true,
        city: true,
        province: true,
        postal_code: true,
        country: true,
        npwp: true,
      })
      .safeParse(normalizedInput);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid business profile.',
      };
    }

    const business = await updateBusinessProfile(parsed.data);
    revalidateSettingsPaths();
    return { ok: true, business };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(err, 'Failed to update business profile.'),
    };
  }
}

export async function updateInvoiceDefaultsAction(input: {
  default_currency: CurrencyCode;
  payment_terms_days: number;
  invoice_prefix: string;
  default_notes?: string | null;
  default_terms?: string | null;
}): Promise<{ ok: true; business: Business } | { ok: false; error: string }> {
  try {
    const normalizedInput = {
      default_currency: input.default_currency,
      payment_terms_days: input.payment_terms_days,
      invoice_prefix: input.invoice_prefix?.trim().toUpperCase() || 'INV',
      default_notes: normalizeOptionalText(input.default_notes),
      default_terms: normalizeOptionalText(input.default_terms),
    };

    const parsed = businessProfileSchema
      .pick({
        default_currency: true,
        payment_terms_days: true,
        invoice_prefix: true,
        default_notes: true,
        default_terms: true,
      })
      .safeParse(normalizedInput);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid invoice defaults.',
      };
    }

    const business = await updateBusinessProfile(parsed.data);
    revalidateSettingsPaths();
    return { ok: true, business };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(err, 'Failed to update invoice defaults.'),
    };
  }
}

export async function toggleOnlinePaymentsAction(
  enabled: boolean
): Promise<{ ok: true; business: Business } | { ok: false; error: string }> {
  try {
    const business = await updateBusinessProfile({
      online_payments_enabled: Boolean(enabled),
    });
    revalidateSettingsPaths();
    return { ok: true, business };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to update online payments setting.',
    };
  }
}

export async function createBankAccountAction(input: {
  bank_name: string;
  account_name: string;
  account_number: string;
  is_default?: boolean;
}): Promise<
  { ok: true; bankAccount: BankAccount } | { ok: false; error: string }
> {
  try {
    const parsed = bankAccountSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? 'Invalid bank account details.',
      };
    }

    const bankAccount = await createBankAccount(parsed.data);
    revalidateSettingsPaths();
    return { ok: true, bankAccount };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to add bank account.',
    };
  }
}

export async function deleteBankAccountAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!id?.trim()) {
      return { ok: false, error: 'Bank account ID is required.' };
    }
    await deleteBankAccount(id);
    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to remove bank account.',
    };
  }
}

export async function setDefaultBankAccountAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!id?.trim()) {
      return { ok: false, error: 'Bank account ID is required.' };
    }

    await setDefaultBankAccount(id.trim());
    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(err, 'Failed to set default bank account.'),
    };
  }
}

export async function createTaxRateAction(input: {
  name: string;
  rate: number;
  is_withholding?: boolean;
  is_default?: boolean;
}): Promise<{ ok: true; taxRate: TaxRate } | { ok: false; error: string }> {
  try {
    const parsed = taxRateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid tax rate.',
      };
    }

    const taxRate = await createTaxRate(parsed.data);
    revalidateSettingsPaths();
    return { ok: true, taxRate };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to add tax rate.',
    };
  }
}

export async function deleteTaxRateAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!id?.trim()) {
      return { ok: false, error: 'Tax rate ID is required.' };
    }
    await deleteTaxRate(id);
    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to remove tax rate.',
    };
  }
}

export async function toggleDefaultTaxRateAction(
  id: string,
  isDefault: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!id?.trim()) {
      return { ok: false, error: 'Tax rate ID is required.' };
    }

    await toggleDefaultTaxRate(id.trim(), Boolean(isDefault));
    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(err, 'Failed to update tax default.'),
    };
  }
}

export async function updateAccountAction(input: {
  full_name?: string | null;
  locale?: Locale;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const patch: { full_name?: string | null; locale?: Locale } = {};
    if (input.full_name !== undefined) {
      patch.full_name = input.full_name?.trim() || null;
    }
    if (input.locale !== undefined) {
      const parsedLocale = localeSchema.safeParse(input.locale);
      if (!parsedLocale.success) {
        return { ok: false, error: 'Unsupported language.' };
      }
      patch.locale = parsedLocale.data;
    }

    await updateBusinessProfile(patch);
    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to update account.',
    };
  }
}
