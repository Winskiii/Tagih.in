'use server';

import { revalidatePath } from 'next/cache';
import {
  createBankAccount,
  createTaxRate,
  deleteBankAccount,
  deleteTaxRate,
  getActiveContext,
  updateBusinessProfile,
} from '@/lib/data/repository';
import { mutateDemoStore } from '@/lib/demo-store';
import { isDemoMode } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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
      .safeParse(input);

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
      error:
        err instanceof Error
          ? err.message
          : 'Failed to update business profile.',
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
    const parsed = businessProfileSchema
      .pick({
        default_currency: true,
        payment_terms_days: true,
        invoice_prefix: true,
        default_notes: true,
        default_terms: true,
      })
      .safeParse(input);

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
      error:
        err instanceof Error
          ? err.message
          : 'Failed to update invoice defaults.',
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

    if (isDemoMode()) {
      mutateDemoStore((db) => {
        const exists = db.bank_accounts.some((b) => b.id === id);
        if (!exists) throw new Error('Bank account not found.');
        db.bank_accounts.forEach((b) => {
          b.is_default = b.id === id;
        });
      });
    } else {
      const ctx = await getActiveContext();
      const supabase = await createSupabaseServerClient();
      await supabase
        .from('bank_accounts')
        .update({ is_default: false })
        .eq('business_id', ctx.business.id);

      const { error } = await supabase
        .from('bank_accounts')
        .update({ is_default: true })
        .eq('id', id)
        .eq('business_id', ctx.business.id);

      if (error) {
        throw new Error(error.message);
      }
    }

    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to set default bank account.',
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

    if (isDemoMode()) {
      mutateDemoStore((db) => {
        const target = db.tax_rates.find((t) => t.id === id && !t.archived_at);
        if (!target) throw new Error('Tax rate not found.');
        target.is_default = Boolean(isDefault);
      });
    } else {
      const ctx = await getActiveContext();
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase
        .from('tax_rates')
        .update({ is_default: Boolean(isDefault) })
        .eq('id', id)
        .eq('business_id', ctx.business.id);
      if (error) throw new Error(error.message);
    }

    revalidateSettingsPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to update tax default.',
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
