'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { Logo } from '@/components/ui/Logo';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { useFormDraft } from '@/lib/use-form-draft';
import type { CurrencyCode, Locale } from '@/lib/types';

interface OnboardingFormState {
  name: string;
  legal_name: string;
  email: string;
  npwp: string;
  address_line1: string;
  city: string;
  default_currency: CurrencyCode;
  payment_terms_days: number;
  invoice_prefix: string;
  locale: Locale;
  bank_name: string;
  account_name: string;
  account_number: string;
  online_payments_enabled: boolean;
}

export default function OnboardingPage() {
  const t = useTranslations('onboarding');
  const currentLocale = useLocale() as Locale;
  const router = useRouter();
  const { toast } = useToast();

  const [submitting, setSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const isDemoMode =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const initialDraft = React.useMemo(
    () => ({
      step: 1 as 1 | 2 | 3,
      form: {
        name: isDemoMode ? 'Winston Studio' : '',
        legal_name: '',
        email: isDemoMode ? 'winston@tagihin.id' : '',
        npwp: '',
        address_line1: isDemoMode ? 'Jl. Kemang Raya No. 18' : '',
        city: isDemoMode ? 'Jakarta Selatan' : '',
        default_currency: 'IDR' as CurrencyCode,
        payment_terms_days: 14,
        invoice_prefix: 'INV',
        locale: currentLocale,
        bank_name: isDemoMode ? 'BCA' : '',
        account_name: isDemoMode ? 'Winston Juliand' : '',
        account_number: isDemoMode ? '1234567890' : '',
        online_payments_enabled: true,
      } satisfies OnboardingFormState,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [draft, setDraft, clearDraft] = useFormDraft<{
    step: 1 | 2 | 3;
    form: OnboardingFormState;
  }>('onboarding', initialDraft);

  const step = draft.step;
  const form = draft.form;

  const setStep = (
    updater: (1 | 2 | 3) | ((prev: 1 | 2 | 3) => 1 | 2 | 3)
  ) => {
    setDraft((prev) => ({
      ...prev,
      step: typeof updater === 'function' ? updater(prev.step) : updater,
    }));
  };

  const updateField = <K extends keyof OnboardingFormState>(
    key: K,
    value: OnboardingFormState[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      form: { ...prev.form, [key]: value },
    }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validateStep = (targetStep: 1 | 2 | 3): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (!form.name.trim()) {
        nextErrors.name = 'Business name is required.';
      }
      if (form.npwp.trim()) {
        const digits = form.npwp.replace(/\D/g, '');
        if (digits.length !== 15 && digits.length !== 16) {
          nextErrors.npwp = 'NPWP should contain 15 or 16 digits.';
        }
      }
    }

    if (targetStep === 2) {
      const prefix = form.invoice_prefix.trim();
      if (!prefix || prefix.length > 10 || !/^[A-Za-z0-9-]+$/.test(prefix)) {
        nextErrors.invoice_prefix =
          'Use 1–10 letters, numbers, or hyphens (e.g. INV).';
      }
      if (
        Number.isNaN(form.payment_terms_days) ||
        form.payment_terms_days < 0 ||
        form.payment_terms_days > 365
      ) {
        nextErrors.payment_terms_days = 'Enter a number between 0 and 365.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
  };

  const handleSubmit = async (skipBank = false) => {
    if (!validateStep(1) || !validateStep(2)) return;

    setSubmitting(true);
    try {
      const hasBank =
        !skipBank &&
        Boolean(
          form.bank_name.trim() &&
            form.account_name.trim() &&
            form.account_number.trim()
        );

      const payload = {
        name: form.name.trim(),
        legal_name: form.legal_name.trim() || null,
        email: form.email.trim() || null,
        npwp: form.npwp.trim() || null,
        address_line1: form.address_line1.trim() || null,
        city: form.city.trim() || null,
        country: 'ID',
        default_currency: form.default_currency,
        payment_terms_days: Number(form.payment_terms_days) || 14,
        invoice_prefix: form.invoice_prefix.trim().toUpperCase(),
        locale: form.locale,
        online_payments_enabled: form.online_payments_enabled,
        bank_name: hasBank ? form.bank_name.trim() : null,
        account_name: hasBank ? form.account_name.trim() : null,
        account_number: hasBank ? form.account_number.trim() : null,
      };

      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || 'Could not save onboarding details.');
      }

      clearDraft();
      toast({
        title: 'Workspace ready',
        description: `${form.name.trim()} is configured.`,
        variant: 'success',
      });
      router.push('/app/dashboard');
    } catch (err) {
      toast({
        title: 'Setup did not save',
        description:
          err instanceof Error ? err.message : 'Please try again in a moment.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const stepTitles: Record<1 | 2 | 3, string> = {
    1: t('step1Title'),
    2: t('step2Title'),
    3: t('step3Title'),
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17191c]">
      <header className="mx-auto flex h-20 w-full max-w-[1200px] items-center justify-between px-6 lg:px-10">
        <Link href="/" aria-label="Tagihin home">
          <Logo size="md" />
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto w-full max-w-[600px] flex-1 px-6 pb-20 pt-8">
        {/* Progress Stepper */}
        <div className="mb-8">
          <p className="text-[14px] text-[#979799]">
            {t('stepOf', { step })}
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2" aria-hidden="true">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={
                  idx <= step
                    ? 'h-1 rounded-full bg-[#17191c] transition-colors'
                    : 'h-1 rounded-full bg-[#f2f2f3] transition-colors'
                }
              />
            ))}
          </div>
          <h1 className="font-serif-display mt-6 text-[34px] font-normal leading-[1.2] tracking-[-0.66px] text-[#17191c] sm:text-[44px]">
            {stepTitles[step]}
          </h1>
        </div>

        {/* Step Form inside Neutral Mist Card */}
        <Card variant="neutral" padding="xl">
          {step === 1 && (
            <div className="space-y-4">
              <Input
                label={t('businessName')}
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                error={errors.name}
                placeholder="Winston Studio"
                required
              />
              <Input
                label={t('legalName')}
                value={form.legal_name}
                onChange={(e) => updateField('legal_name', e.target.value)}
                placeholder="PT Winston Desain Nusantara"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  type="email"
                  label={t('email')}
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="billing@studio.id"
                />
                <Input
                  label={t('npwp')}
                  value={form.npwp}
                  onChange={(e) => updateField('npwp', e.target.value)}
                  error={errors.npwp}
                  placeholder="01.234.567.8-901.000"
                  hint="15 or 16 digits (optional)"
                />
              </div>
              <Input
                label={t('address')}
                value={form.address_line1}
                onChange={(e) => updateField('address_line1', e.target.value)}
                placeholder="Jl. Kemang Raya No. 18"
              />
              <Input
                label={t('city')}
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Jakarta Selatan"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label={t('defaultCurrency')}
                  value={form.default_currency}
                  onChange={(e) =>
                    updateField(
                      'default_currency',
                      e.target.value as CurrencyCode
                    )
                  }
                >
                  <option value="IDR">IDR — Indonesian Rupiah (Rp)</option>
                  <option value="USD">USD — US Dollar ($)</option>
                  <option value="SGD">SGD — Singapore Dollar (S$)</option>
                  <option value="EUR">EUR — Euro (€)</option>
                  <option value="AUD">AUD — Australian Dollar (A$)</option>
                </Select>

                <Select
                  label={t('language')}
                  value={form.locale}
                  onChange={(e) =>
                    updateField('locale', e.target.value as Locale)
                  }
                >
                  <option value="en">English (EN)</option>
                  <option value="id">Bahasa Indonesia (ID)</option>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  type="number"
                  min={0}
                  max={365}
                  label={t('paymentTerms')}
                  value={String(form.payment_terms_days)}
                  onChange={(e) =>
                    updateField('payment_terms_days', Number(e.target.value))
                  }
                  error={errors.payment_terms_days}
                />
                <Input
                  label={t('invoicePrefix')}
                  value={form.invoice_prefix}
                  onChange={(e) =>
                    updateField('invoice_prefix', e.target.value.toUpperCase())
                  }
                  error={errors.invoice_prefix}
                  maxLength={10}
                  hint={`Preview: ${form.invoice_prefix || 'INV'}-2026-0001`}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Input
                label={t('bankName')}
                value={form.bank_name}
                onChange={(e) => updateField('bank_name', e.target.value)}
                placeholder="BCA, Bank Mandiri, BNI…"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label={t('accountName')}
                  value={form.account_name}
                  onChange={(e) => updateField('account_name', e.target.value)}
                  placeholder="Winston Juliand"
                />
                <Input
                  label={t('accountNumber')}
                  value={form.account_number}
                  onChange={(e) =>
                    updateField('account_number', e.target.value)
                  }
                  placeholder="1234567890"
                />
              </div>

              <label className="mt-2 flex cursor-pointer items-start gap-3 rounded-[16px] bg-white p-4 border border-[#ececec]">
                <input
                  type="checkbox"
                  checked={form.online_payments_enabled}
                  onChange={(e) =>
                    updateField('online_payments_enabled', e.target.checked)
                  }
                  className="mt-1 h-4 w-4 accent-[#17191c] cursor-pointer"
                />
                <div>
                  <p className="text-[15px] font-[450] text-[#17191c]">
                    {t('enableOnlinePayments')}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#6b6f7a]">
                    Clients can pay IDR via QRIS, Virtual Account, or e-wallet,
                    and international currencies via card.
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* Actions Row */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <div>
              {step > 1 ? (
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  disabled={submitting}
                >
                  {t('back')}
                </Button>
              ) : (
                <Link
                  href="/app/dashboard"
                  className="text-[15px] text-[#6b6f7a] underline-offset-4 hover:text-[#17191c] hover:underline"
                >
                  {t('skip')}
                </Link>
              )}
            </div>

            <div className="flex items-center gap-3">
              {step === 3 && (
                <Button
                  variant="ghost"
                  size="md"
                  disabled={submitting}
                  onClick={() => handleSubmit(true)}
                >
                  {t('skip')}
                </Button>
              )}

              {step < 3 ? (
                <Button variant="primary" size="md" onClick={handleNext}>
                  {t('next')}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  loading={submitting}
                  onClick={() => handleSubmit(false)}
                >
                  {t('finish')}
                </Button>
              )}
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
