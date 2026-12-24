'use client';

import * as React from 'react';
import { Download, LogOut, Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import {
  createBankAccountAction,
  createTaxRateAction,
  deleteBankAccountAction,
  deleteTaxRateAction,
  setDefaultBankAccountAction,
  toggleDefaultTaxRateAction,
  toggleOnlinePaymentsAction,
  updateAccountAction,
  updateBusinessProfileAction,
  updateInvoiceDefaultsAction,
} from '@/app/actions/settings';
import {
  Badge,
  Button,
  buttonStyles,
  Card,
  Input,
  Modal,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useToast,
} from '@/components/ui';
import type {
  BankAccount,
  Business,
  CurrencyCode,
  Locale,
  Profile,
  TaxRate,
} from '@/lib/types';

export interface SettingsClientProps {
  profile: Profile;
  business: Business;
  bankAccounts: BankAccount[];
  taxRates: TaxRate[];
  isDemo: boolean;
}

export function SettingsClient({
  profile,
  business,
  bankAccounts: initialBankAccounts,
  taxRates: initialTaxRates,
  isDemo,
}: SettingsClientProps) {
  const t = useTranslations('settings');
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  // Tab 1: Business profile
  const [profileForm, setProfileForm] = React.useState({
    name: business.name ?? '',
    legal_name: business.legal_name ?? '',
    email: business.email ?? '',
    phone: business.phone ?? '',
    npwp: business.npwp ?? '',
    address_line1: business.address_line1 ?? '',
    address_line2: business.address_line2 ?? '',
    city: business.city ?? '',
    province: business.province ?? '',
    postal_code: business.postal_code ?? '',
    country: business.country ?? 'ID',
  });
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Tab 2: Invoice defaults
  const [defaultsForm, setDefaultsForm] = React.useState({
    default_currency: business.default_currency,
    payment_terms_days: business.payment_terms_days,
    invoice_prefix: business.invoice_prefix,
    default_notes: business.default_notes ?? '',
    default_terms: business.default_terms ?? '',
  });
  const [savingDefaults, setSavingDefaults] = React.useState(false);

  // Tab 3: Payments & Bank accounts
  const [onlineEnabled, setOnlineEnabled] = React.useState(
    business.online_payments_enabled
  );
  const [togglingOnline, setTogglingOnline] = React.useState(false);
  const [bankAccounts, setBankAccounts] =
    React.useState<BankAccount[]>(initialBankAccounts);
  const [newBank, setNewBank] = React.useState({
    bank_name: '',
    account_name: business.name ?? '',
    account_number: '',
    is_default: initialBankAccounts.length === 0,
  });
  const [addingBank, setAddingBank] = React.useState(false);
  const [busyBankId, setBusyBankId] = React.useState<string | null>(null);

  // Tab 4: Tax rates
  const [taxRates, setTaxRates] = React.useState<TaxRate[]>(initialTaxRates);
  const [newTax, setNewTax] = React.useState({
    name: '',
    rate: '',
    is_withholding: false,
    is_default: false,
  });
  const [addingTax, setAddingTax] = React.useState(false);
  const [busyTaxId, setBusyTaxId] = React.useState<string | null>(null);

  // Tab 5: Account
  const [fullName, setFullName] = React.useState(profile.full_name ?? '');
  const [savingAccount, setSavingAccount] = React.useState(false);
  const [switchingLocale, setSwitchingLocale] = React.useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = React.useState('');
  const [deletingAccount, setDeletingAccount] = React.useState(false);

  const currentYear = new Date().getFullYear();
  const previewNumber = `${(defaultsForm.invoice_prefix || 'INV').toUpperCase()}-${currentYear}-${String(
    business.next_invoice_seq
  ).padStart(4, '0')}`;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateBusinessProfileAction({
      name: profileForm.name,
      legal_name: profileForm.legal_name || null,
      email: profileForm.email || null,
      phone: profileForm.phone || null,
      npwp: profileForm.npwp || null,
      address_line1: profileForm.address_line1 || null,
      address_line2: profileForm.address_line2 || null,
      city: profileForm.city || null,
      province: profileForm.province || null,
      postal_code: profileForm.postal_code || null,
      country: profileForm.country || 'ID',
    });
    setSavingProfile(false);

    if (res.ok) {
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Could not save', description: res.error, variant: 'error' });
    }
  };

  const handleSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDefaults(true);
    const res = await updateInvoiceDefaultsAction({
      default_currency: defaultsForm.default_currency,
      payment_terms_days: Number(defaultsForm.payment_terms_days),
      invoice_prefix: defaultsForm.invoice_prefix.trim().toUpperCase(),
      default_notes: defaultsForm.default_notes || null,
      default_terms: defaultsForm.default_terms || null,
    });
    setSavingDefaults(false);

    if (res.ok) {
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Could not save', description: res.error, variant: 'error' });
    }
  };

  const handleToggleOnline = async () => {
    const next = !onlineEnabled;
    setTogglingOnline(true);
    setOnlineEnabled(next);
    const res = await toggleOnlinePaymentsAction(next);
    setTogglingOnline(false);

    if (res.ok) {
      toast({
        title: t('saved'),
        description: next
          ? 'Online payments enabled on public invoice pages.'
          : 'Online payments paused. Bank transfer details remain visible.',
        variant: 'success',
      });
      router.refresh();
    } else {
      setOnlineEnabled(!next);
      toast({ title: 'Update failed', description: res.error, variant: 'error' });
    }
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingBank(true);
    const res = await createBankAccountAction({
      bank_name: newBank.bank_name,
      account_name: newBank.account_name,
      account_number: newBank.account_number,
      is_default: newBank.is_default,
    });
    setAddingBank(false);

    if (res.ok) {
      setBankAccounts((prev) => {
        const updated = res.bankAccount.is_default
          ? prev.map((b) => ({ ...b, is_default: false }))
          : prev;
        return [...updated, res.bankAccount];
      });
      setNewBank({
        bank_name: '',
        account_name: business.name ?? '',
        account_number: '',
        is_default: false,
      });
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({
        title: 'Could not add bank account',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleSetDefaultBank = async (id: string) => {
    setBusyBankId(id);
    const res = await setDefaultBankAccountAction(id);
    setBusyBankId(null);

    if (res.ok) {
      setBankAccounts((prev) =>
        prev.map((b) => ({ ...b, is_default: b.id === id }))
      );
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Update failed', description: res.error, variant: 'error' });
    }
  };

  const handleDeleteBank = async (id: string) => {
    setBusyBankId(id);
    const res = await deleteBankAccountAction(id);
    setBusyBankId(null);

    if (res.ok) {
      setBankAccounts((prev) => {
        const remaining = prev.filter((b) => b.id !== id);
        if (remaining.length > 0 && !remaining.some((b) => b.is_default)) {
          remaining[0] = { ...remaining[0], is_default: true };
        }
        return remaining;
      });
      toast({ title: 'Bank account removed', variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Remove failed', description: res.error, variant: 'error' });
    }
  };

  const handleAddTax = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingTax(true);
    const res = await createTaxRateAction({
      name: newTax.name,
      rate: Number(newTax.rate),
      is_withholding: newTax.is_withholding,
      is_default: newTax.is_default,
    });
    setAddingTax(false);

    if (res.ok) {
      setTaxRates((prev) => [...prev, res.taxRate]);
      setNewTax({
        name: '',
        rate: '',
        is_withholding: false,
        is_default: false,
      });
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({
        title: 'Could not add tax rate',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleToggleDefaultTax = async (tax: TaxRate) => {
    setBusyTaxId(tax.id);
    const next = !tax.is_default;
    const res = await toggleDefaultTaxRateAction(tax.id, next);
    setBusyTaxId(null);

    if (res.ok) {
      setTaxRates((prev) =>
        prev.map((item) =>
          item.id === tax.id ? { ...item, is_default: next } : item
        )
      );
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Update failed', description: res.error, variant: 'error' });
    }
  };

  const handleDeleteTax = async (id: string) => {
    setBusyTaxId(id);
    const res = await deleteTaxRateAction(id);
    setBusyTaxId(null);

    if (res.ok) {
      setTaxRates((prev) => prev.filter((item) => item.id !== id));
      toast({ title: 'Tax rate removed', variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Remove failed', description: res.error, variant: 'error' });
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccount(true);
    const res = await updateAccountAction({ full_name: fullName });
    setSavingAccount(false);

    if (res.ok) {
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({ title: 'Could not save', description: res.error, variant: 'error' });
    }
  };

  const handleSwitchLanguage = async (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    setSwitchingLocale(true);
    await updateAccountAction({ locale: nextLocale });
    router.replace(pathname, { locale: nextLocale });
    setSwitchingLocale(false);
  };

  const handleSignOut = async () => {
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseAnonKey) {
        const { createBrowserClient } = await import('@supabase/ssr');
        const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
        await supabase.auth.signOut();
      }
    } catch {
      // Safe fallback in demo mode
    }
    router.push('/login');
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmation !== 'DELETE' || deletingAccount) return;

    setDeletingAccount(true);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: deleteConfirmation }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        mode?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        setDeletingAccount(false);
        toast({
          title: locale === 'id' ? 'Gagal menghapus akun' : 'Could not delete account',
          description:
            data?.error ??
            (locale === 'id'
              ? 'Terjadi kesalahan saat menghapus akun.'
              : 'Something went wrong while deleting your account.'),
          variant: 'error',
        });
        return;
      }

      setDeleteModalOpen(false);
      setDeleteConfirmation('');
      setDeletingAccount(false);
      toast({
        title: locale === 'id' ? 'Akun dihapus' : 'Account deleted',
        description:
          data.mode === 'demo'
            ? locale === 'id'
              ? 'Data demo lokal telah direset.'
              : 'Local demo workspace has been reset.'
            : locale === 'id'
              ? 'Akun dan seluruh data bisnismu telah dihapus permanen.'
              : 'Your account and all business records have been permanently removed.',
        variant: 'success',
      });
      router.push('/');
      router.refresh();
    } catch {
      setDeletingAccount(false);
      toast({
        title: locale === 'id' ? 'Gagal menghapus akun' : 'Could not delete account',
        description:
          locale === 'id'
            ? 'Tidak dapat terhubung ke server.'
            : 'Unable to reach the server.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-serif-display text-[32px] font-normal leading-[1.2] tracking-[-0.66px] text-[#17191c] sm:text-[44px]">
          {t('title')}
        </h1>
      </header>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList>
          <TabsTrigger value="profile">{t('tabs.profile')}</TabsTrigger>
          <TabsTrigger value="invoices">{t('tabs.invoices')}</TabsTrigger>
          <TabsTrigger value="payments">{t('tabs.payments')}</TabsTrigger>
          <TabsTrigger value="taxes">{t('tabs.taxes')}</TabsTrigger>
          <TabsTrigger value="account">{t('tabs.account')}</TabsTrigger>
        </TabsList>

        {/* 1. Business Profile */}
        <TabsContent value="profile">
          <Card variant="neutral" padding="lg" className="max-w-[760px]">
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <h2 className="text-[20px] font-[450] text-[#17191c]">
                  {t('tabs.profile')}
                </h2>
                <p className="mt-1 text-[14px] text-[#6b6f7a]">
                  Appears on your invoices, PDFs, and client emails.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Business name"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
                <Input
                  label="Legal name"
                  value={profileForm.legal_name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, legal_name: e.target.value }))
                  }
                  placeholder="PT Winston Kreatif Nusantara"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  type="email"
                  label="Business email"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="billing@studio.id"
                />
                <Input
                  label="Phone"
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder="+62 812 0000 0000"
                />
              </div>

              <Input
                label="NPWP"
                value={profileForm.npwp}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, npwp: e.target.value }))
                }
                placeholder="01.234.567.8-901.000"
                hint="15–16 digits (optional)"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Address line 1"
                  value={profileForm.address_line1}
                  onChange={(e) =>
                    setProfileForm((p) => ({
                      ...p,
                      address_line1: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Address line 2"
                  value={profileForm.address_line2}
                  onChange={(e) =>
                    setProfileForm((p) => ({
                      ...p,
                      address_line2: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="City"
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, city: e.target.value }))
                  }
                />
                <Input
                  label="Province"
                  value={profileForm.province}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, province: e.target.value }))
                  }
                />
                <Input
                  label="Postal code"
                  value={profileForm.postal_code}
                  onChange={(e) =>
                    setProfileForm((p) => ({
                      ...p,
                      postal_code: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={savingProfile}>
                  {t('save')}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        {/* 2. Invoice Defaults */}
        <TabsContent value="invoices">
          <Card variant="neutral" padding="lg" className="max-w-[760px]">
            <form onSubmit={handleSaveDefaults} className="space-y-5">
              <div>
                <h2 className="text-[20px] font-[450] text-[#17191c]">
                  {t('tabs.invoices')}
                </h2>
                <p className="mt-1 text-[14px] text-[#6b6f7a]">
                  Pre-filled whenever you start a new invoice.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Select
                  label="Default currency"
                  value={defaultsForm.default_currency}
                  onChange={(e) =>
                    setDefaultsForm((p) => ({
                      ...p,
                      default_currency: e.target.value as CurrencyCode,
                    }))
                  }
                >
                  <option value="IDR">IDR — Rupiah (Rp)</option>
                  <option value="USD">USD — US Dollar ($)</option>
                  <option value="SGD">SGD — Singapore Dollar (S$)</option>
                  <option value="EUR">EUR — Euro (€)</option>
                  <option value="AUD">AUD — Australian Dollar (A$)</option>
                </Select>

                <Input
                  type="number"
                  min={0}
                  max={365}
                  label="Payment terms (days)"
                  value={String(defaultsForm.payment_terms_days)}
                  onChange={(e) =>
                    setDefaultsForm((p) => ({
                      ...p,
                      payment_terms_days: Number(e.target.value),
                    }))
                  }
                />

                <Input
                  label="Invoice prefix"
                  maxLength={10}
                  value={defaultsForm.invoice_prefix}
                  onChange={(e) =>
                    setDefaultsForm((p) => ({
                      ...p,
                      invoice_prefix: e.target.value.toUpperCase(),
                    }))
                  }
                  hint={`Next: ${previewNumber}`}
                />
              </div>

              <Textarea
                label="Default notes"
                rows={3}
                value={defaultsForm.default_notes}
                onChange={(e) =>
                  setDefaultsForm((p) => ({
                    ...p,
                    default_notes: e.target.value,
                  }))
                }
                placeholder="Thank you for working with us."
              />

              <Textarea
                label="Default payment terms"
                rows={3}
                value={defaultsForm.default_terms}
                onChange={(e) =>
                  setDefaultsForm((p) => ({
                    ...p,
                    default_terms: e.target.value,
                  }))
                }
                placeholder="Payment due within 14 days via bank transfer, QRIS, or Virtual Account."
              />

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  loading={savingDefaults}
                >
                  {t('save')}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        {/* 3. Payments & Bank Accounts */}
        <TabsContent value="payments" className="space-y-6 max-w-[760px]">
          {/* Online Payments Toggle */}
          <Card variant="neutral" padding="lg">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-[520px]">
                <h2 className="text-[20px] font-[450] text-[#17191c]">
                  Online payments
                </h2>
                <p className="mt-1 text-[14px] leading-[1.5] text-[#6b6f7a]">
                  Allow clients to pay IDR invoices online with Xendit (QRIS,
                  Virtual Accounts, OVO, DANA, cards) and international
                  currencies via Stripe Checkout.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={onlineEnabled}
                aria-label="Toggle online payments"
                disabled={togglingOnline}
                onClick={handleToggleOnline}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                  onlineEnabled ? 'bg-[#17191c]' : 'bg-[#d4d5d8]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform duration-150 ${
                    onlineEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </Card>

          {/* Bank Accounts CRUD */}
          <Card variant="neutral" padding="lg" className="space-y-6">
            <div>
              <h2 className="text-[20px] font-[450] text-[#17191c]">
                Bank accounts
              </h2>
              <p className="mt-1 text-[14px] text-[#6b6f7a]">
                Shown on invoice PDFs and public payment pages for direct
                transfers.
              </p>
            </div>

            {bankAccounts.length > 0 && (
              <ul className="space-y-3">
                {bankAccounts.map((bank) => (
                  <li
                    key={bank.id}
                    className="flex flex-col gap-3 rounded-[16px] border border-[#ececec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[15px] font-[480] text-[#17191c]">
                          {bank.bank_name}
                        </p>
                        {bank.is_default && (
                          <Badge variant="ink">{t('default')}</Badge>
                        )}
                      </div>
                      <p className="tabular-nums mt-0.5 text-[14px] text-[#17191c]">
                        {bank.account_number}
                      </p>
                      <p className="text-[13px] text-[#6b6f7a]">
                        {bank.account_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!bank.is_default && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyBankId === bank.id}
                          onClick={() => handleSetDefaultBank(bank.id)}
                        >
                          Set default
                        </Button>
                      )}
                      <Button
                        variant="subtle"
                        size="sm"
                        disabled={busyBankId === bank.id}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />}
                        onClick={() => handleDeleteBank(bank.id)}
                      >
                        {t('remove')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={handleAddBank}
              className="space-y-4 border-t border-[#ececec] pt-5"
            >
              <p className="text-[15px] font-[450] text-[#17191c]">
                {t('addBank')}
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Bank name"
                  value={newBank.bank_name}
                  onChange={(e) =>
                    setNewBank((p) => ({ ...p, bank_name: e.target.value }))
                  }
                  placeholder="BCA"
                  required
                />
                <Input
                  label="Account holder"
                  value={newBank.account_name}
                  onChange={(e) =>
                    setNewBank((p) => ({ ...p, account_name: e.target.value }))
                  }
                  placeholder="Winston Juliand"
                  required
                />
                <Input
                  label="Account number"
                  value={newBank.account_number}
                  onChange={(e) =>
                    setNewBank((p) => ({
                      ...p,
                      account_number: e.target.value,
                    }))
                  }
                  placeholder="1234567890"
                  required
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] text-[#17191c]">
                  <input
                    type="checkbox"
                    checked={newBank.is_default}
                    onChange={(e) =>
                      setNewBank((p) => ({
                        ...p,
                        is_default: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#17191c] cursor-pointer"
                  />
                  <span>Use as default bank account</span>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={addingBank}
                  leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
                >
                  {t('addBank')}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        {/* 4. Tax Rates */}
        <TabsContent value="taxes">
          <Card variant="neutral" padding="lg" className="max-w-[760px] space-y-6">
            <div>
              <h2 className="text-[20px] font-[450] text-[#17191c]">
                {t('tabs.taxes')}
              </h2>
              <p className="mt-1 text-[14px] text-[#6b6f7a]">
                Configure additive taxes (such as PPN 11%) and withholding taxes
                (such as PPh 23).
              </p>
            </div>

            {taxRates.length > 0 && (
              <ul className="space-y-3">
                {taxRates.map((tax) => (
                  <li
                    key={tax.id}
                    className="flex flex-col gap-3 rounded-[16px] border border-[#ececec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-[480] text-[#17191c]">
                        {tax.name}
                      </span>
                      <span className="tabular-nums text-[14px] text-[#6b6f7a]">
                        {tax.is_withholding ? '−' : '+'}
                        {tax.rate}%
                      </span>
                      <Badge variant="neutral">
                        {tax.is_withholding ? 'Withholding' : 'Additive'}
                      </Badge>
                      {tax.is_default && (
                        <Badge variant="ink">{t('default')}</Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyTaxId === tax.id}
                        onClick={() => handleToggleDefaultTax(tax)}
                      >
                        {tax.is_default ? 'Unset default' : 'Set default'}
                      </Button>
                      <Button
                        variant="subtle"
                        size="sm"
                        disabled={busyTaxId === tax.id}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />}
                        onClick={() => handleDeleteTax(tax.id)}
                      >
                        {t('remove')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={handleAddTax}
              className="space-y-4 border-t border-[#ececec] pt-5"
            >
              <p className="text-[15px] font-[450] text-[#17191c]">
                {t('addTax')}
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Tax name"
                  value={newTax.name}
                  onChange={(e) =>
                    setNewTax((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="PPN 12% or PPh 23"
                  required
                />
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  label="Rate (%)"
                  value={newTax.rate}
                  onChange={(e) =>
                    setNewTax((p) => ({ ...p, rate: e.target.value }))
                  }
                  placeholder="11"
                  required
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] text-[#17191c]">
                    <input
                      type="checkbox"
                      checked={newTax.is_withholding}
                      onChange={(e) =>
                        setNewTax((p) => ({
                          ...p,
                          is_withholding: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#17191c] cursor-pointer"
                    />
                    <span>{t('withholding')}</span>
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] text-[#17191c]">
                    <input
                      type="checkbox"
                      checked={newTax.is_default}
                      onChange={(e) =>
                        setNewTax((p) => ({
                          ...p,
                          is_default: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#17191c] cursor-pointer"
                    />
                    <span>{t('default')}</span>
                  </label>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={addingTax}
                  leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
                >
                  {t('addTax')}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        {/* 5. Account */}
        <TabsContent value="account" className="space-y-6 max-w-[760px]">
          <Card variant="neutral" padding="lg">
            <form onSubmit={handleSaveAccount} className="space-y-5">
              <div>
                <h2 className="text-[20px] font-[450] text-[#17191c]">
                  {t('tabs.account')}
                </h2>
                <p className="mt-1 text-[14px] text-[#6b6f7a]">
                  Personal details and workspace language.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Winston Juliand"
                />
                <Input label="Email" value={profile.email} disabled />
              </div>

              {/* Language Switcher EN / ID */}
              <div className="flex flex-col gap-3 rounded-[16px] border border-[#ececec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[15px] font-[450] text-[#17191c]">
                    Interface language
                  </p>
                  <p className="text-[13px] text-[#6b6f7a]">
                    Switch Tagihin between English and Bahasa Indonesia.
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Language"
                  className="inline-flex items-center rounded-full bg-[#f2f2f3] p-1"
                >
                  {(['en', 'id'] as const).map((code) => {
                    const active = locale === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={switchingLocale}
                        onClick={() => handleSwitchLanguage(code)}
                        className={`h-8 rounded-full px-4 text-[13px] transition-all cursor-pointer ${
                          active
                            ? 'bg-white font-[450] text-[#17191c] shadow-[var(--shadow-subtle)]'
                            : 'text-[#6b6f7a] hover:text-[#17191c]'
                        }`}
                      >
                        {code === 'en' ? 'English (EN)' : 'Bahasa (ID)'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={savingAccount}>
                  {t('save')}
                </Button>
              </div>
            </form>
          </Card>

          {isDemo && (
            <Card variant="peach" padding="md">
              <p className="text-[15px] font-[480] text-[#5d2a1a]">
                Demo mode is active
              </p>
              <p className="mt-1 text-[14px] leading-[1.5] text-[#5d2a1a]/85">
                You are exploring Tagihin with pre-populated Winston Studio data
                stored locally. Add your Supabase keys in{' '}
                <code className="font-mono text-[13px]">.env.local</code>{' '}
                anytime to switch to live Postgres and Auth.
              </p>
            </Card>
          )}

          {/* Data & Privacy (UU PDP) */}
          <Card variant="neutral" padding="lg" className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h2 className="text-[20px] font-[450] text-[#17191c]">
                  {t('dataPrivacyTitle')}
                </h2>
                <p className="mt-1 text-[14px] text-[#6b6f7a]">
                  {locale === 'id'
                    ? 'Kelola portabilitas dan penghapusan datamu sesuai UU No. 27 Tahun 2022.'
                    : 'Exercise your data portability and erasure rights under Indonesia UU PDP.'}
                </p>
              </div>
              <div className="flex items-center gap-4 text-[13px] text-[#6b6f7a]">
                <Link
                  href="/privacy"
                  className="underline underline-offset-4 transition-colors hover:text-[#17191c]"
                >
                  {tNav('privacy')}
                </Link>
                <Link
                  href="/terms"
                  className="underline underline-offset-4 transition-colors hover:text-[#17191c]"
                >
                  {tNav('terms')}
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              {/* Export Data (JSON) */}
              <div className="flex flex-col gap-4 rounded-[16px] border border-[#ececec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-[480px]">
                  <p className="text-[15px] font-[450] text-[#17191c]">
                    {t('exportData')}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-[1.5] text-[#6b6f7a]">
                    {t('exportDataHint')}
                  </p>
                </div>
                <a
                  href="/api/account/export"
                  download
                  className={buttonStyles({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'shrink-0 self-start sm:self-center',
                  })}
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  {t('exportData')}
                </a>
              </div>

              {/* Delete Account */}
              <div className="flex flex-col gap-4 rounded-[16px] border border-[#ececec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-[480px]">
                  <p className="text-[15px] font-[450] text-[#17191c]">
                    {t('deleteAccount')}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-[1.5] text-[#6b6f7a]">
                    {t('deleteAccountHint')}
                  </p>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  className="shrink-0 self-start sm:self-center"
                  leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
                  onClick={() => {
                    setDeleteConfirmation('');
                    setDeleteModalOpen(true);
                  }}
                >
                  {t('deleteAccount')}
                </Button>
              </div>
            </div>
          </Card>

          <Card variant="neutral" padding="md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[15px] font-[450] text-[#17191c]">
                  {tNav('signOut')}
                </p>
                <p className="text-[13px] text-[#6b6f7a]">
                  End your current session on this browser.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<LogOut className="h-4 w-4" strokeWidth={1.5} />}
                onClick={handleSignOut}
              >
                {tNav('signOut')}
              </Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Modal
        open={deleteModalOpen}
        onOpenChange={(open) => {
          if (deletingAccount) return;
          setDeleteModalOpen(open);
          if (!open) setDeleteConfirmation('');
        }}
        title={t('deleteConfirmTitle')}
        description={t('deleteConfirmBody')}
      >
        <form onSubmit={handleDeleteAccount} className="space-y-5">
          <Input
            label={
              locale === 'id' ? 'Konfirmasi penghapusan' : 'Deletion confirmation'
            }
            placeholder="DELETE"
            autoComplete="off"
            value={deleteConfirmation}
            onChange={(e) => setDeleteConfirmation(e.target.value)}
            disabled={deletingAccount}
          />
          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deletingAccount}
              onClick={() => {
                setDeleteModalOpen(false);
                setDeleteConfirmation('');
              }}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={deletingAccount}
              disabled={deleteConfirmation !== 'DELETE'}
              leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
            >
              {t('deleteAccount')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
