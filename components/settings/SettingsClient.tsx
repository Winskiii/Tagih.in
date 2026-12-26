'use client';

import * as React from 'react';
import { Download, Eye, EyeOff, KeyRound, LogOut, Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import ParticleButton, {
  type ParticleButtonStatus,
} from '@/components/kokonutui/particle-button';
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

type SettingsTab = 'profile' | 'invoices' | 'payments' | 'taxes' | 'account';

const VALID_SETTINGS_TABS: readonly SettingsTab[] = [
  'profile',
  'invoices',
  'payments',
  'taxes',
  'account',
];

const SETTINGS_DRAFT_STORAGE_KEY = 'tagihin:draft:settings';

interface ProfileFormState {
  name: string;
  legal_name: string;
  email: string;
  phone: string;
  npwp: string;
  address_line1: string;
  address_line2: string;
  city: string;
  province: string;
  postal_code: string;
  country: string;
}

interface DefaultsFormState {
  default_currency: CurrencyCode;
  payment_terms_days: number;
  invoice_prefix: string;
  default_notes: string;
  default_terms: string;
}

interface NewBankFormState {
  bank_name: string;
  account_name: string;
  account_number: string;
  is_default: boolean;
}

interface NewTaxFormState {
  name: string;
  rate: string;
  is_withholding: boolean;
  is_default: boolean;
}

interface SettingsDraftPayload {
  businessId: string;
  activeTab?: SettingsTab;
  profileForm?: ProfileFormState;
  defaultsForm?: DefaultsFormState;
  newBank?: NewBankFormState;
  newTax?: NewTaxFormState;
  fullName?: string;
}

function isValidSettingsTab(value: unknown): value is SettingsTab {
  return (
    typeof value === 'string' &&
    (VALID_SETTINGS_TABS as readonly string[]).includes(value)
  );
}

function shallowEqual<T extends Record<string, unknown>>(a: T, b: T): boolean {
  const keys = Object.keys(a) as Array<keyof T>;
  return keys.every((k) => a[k] === b[k]);
}

function buildInitialProfileForm(business: Business): ProfileFormState {
  return {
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
  };
}

function buildInitialDefaultsForm(business: Business): DefaultsFormState {
  return {
    default_currency: business.default_currency,
    payment_terms_days: business.payment_terms_days,
    invoice_prefix: business.invoice_prefix,
    default_notes: business.default_notes ?? '',
    default_terms: business.default_terms ?? '',
  };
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
  const isId = locale === 'id';
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const [savedProfile, setSavedProfile] = React.useState<ProfileFormState>(() =>
    buildInitialProfileForm(business)
  );
  const [savedDefaults, setSavedDefaults] = React.useState<DefaultsFormState>(
    () => buildInitialDefaultsForm(business)
  );
  const [savedFullName, setSavedFullName] = React.useState(
    profile.full_name ?? ''
  );

  React.useEffect(() => {
    setSavedProfile(buildInitialProfileForm(business));
    setSavedDefaults(buildInitialDefaultsForm(business));
  }, [business]);

  React.useEffect(() => {
    setSavedFullName(profile.full_name ?? '');
  }, [profile.full_name]);

  const initialNewBank = React.useMemo<NewBankFormState>(
    () => ({
      bank_name: '',
      account_name: business.name ?? '',
      account_number: '',
      is_default: initialBankAccounts.length === 0,
    }),
    [business.name, initialBankAccounts.length]
  );
  const initialNewTax = React.useMemo<NewTaxFormState>(
    () => ({
      name: '',
      rate: '',
      is_withholding: false,
      is_default: false,
    }),
    []
  );

  // Active tab (persisted across EN/ID switches)
  const [activeTab, setActiveTab] = React.useState<SettingsTab>('profile');

  // Tab 1: Business profile
  const [profileForm, setProfileForm] =
    React.useState<ProfileFormState>(savedProfile);
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Tab 2: Invoice defaults
  const [defaultsForm, setDefaultsForm] =
    React.useState<DefaultsFormState>(savedDefaults);
  const [savingDefaults, setSavingDefaults] = React.useState(false);

  // Tab 3: Payments & Bank accounts
  const [onlineEnabled, setOnlineEnabled] = React.useState(
    business.online_payments_enabled
  );
  const [togglingOnline, setTogglingOnline] = React.useState(false);
  const [bankAccounts, setBankAccounts] =
    React.useState<BankAccount[]>(initialBankAccounts);
  const [newBank, setNewBank] = React.useState<NewBankFormState>(initialNewBank);
  const [addingBank, setAddingBank] = React.useState(false);
  const [busyBankId, setBusyBankId] = React.useState<string | null>(null);

  // Tab 4: Tax rates
  const [taxRates, setTaxRates] = React.useState<TaxRate[]>(initialTaxRates);
  const [newTax, setNewTax] = React.useState<NewTaxFormState>(initialNewTax);
  const [addingTax, setAddingTax] = React.useState(false);
  const [busyTaxId, setBusyTaxId] = React.useState<string | null>(null);

  // Tab 5: Account
  const [fullName, setFullName] = React.useState(savedFullName);
  const [savingAccount, setSavingAccount] = React.useState(false);
  const [switchingLocale, setSwitchingLocale] = React.useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = React.useState('');
  const [deletingAccount, setDeletingAccount] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [profileBtnStatus, setProfileBtnStatus] =
    React.useState<ParticleButtonStatus>('idle');
  const [defaultsBtnStatus, setDefaultsBtnStatus] =
    React.useState<ParticleButtonStatus>('idle');
  const [accountBtnStatus, setAccountBtnStatus] =
    React.useState<ParticleButtonStatus>('idle');
  const [passwordBtnStatus, setPasswordBtnStatus] =
    React.useState<ParticleButtonStatus>('idle');

  const statusTimersRef = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => {
    const timers = statusTimersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const flashStatus = React.useCallback(
    (
      setter: React.Dispatch<React.SetStateAction<ParticleButtonStatus>>,
      next: 'success' | 'error'
    ) => {
      setter(next);
      const timer = setTimeout(
        () => setter('idle'),
        next === 'success' ? 1700 : 2600
      );
      statusTimersRef.current.push(timer);
    },
    []
  );

  const draftHydratedRef = React.useRef(false);

  const writeDraftToStorage = React.useCallback(
    (overrides?: Partial<SettingsDraftPayload>) => {
      if (typeof window === 'undefined') return;
      try {
        const nextTab = overrides?.activeTab ?? activeTab;
        const nextProfile = overrides?.profileForm ?? profileForm;
        const nextDefaults = overrides?.defaultsForm ?? defaultsForm;
        const nextNewBank = overrides?.newBank ?? newBank;
        const nextNewTax = overrides?.newTax ?? newTax;
        const nextFullName = overrides?.fullName ?? fullName;

        const profileDirty = !shallowEqual(
          nextProfile as unknown as Record<string, unknown>,
          savedProfile as unknown as Record<string, unknown>
        );
        const defaultsDirty = !shallowEqual(
          nextDefaults as unknown as Record<string, unknown>,
          savedDefaults as unknown as Record<string, unknown>
        );
        const bankDirty =
          nextNewBank.bank_name.trim().length > 0 ||
          nextNewBank.account_number.trim().length > 0;
        const taxDirty =
          nextNewTax.name.trim().length > 0 || nextNewTax.rate.trim().length > 0;
        const accountDirty = nextFullName !== savedFullName;

        const hasAnyDraft =
          nextTab !== 'profile' ||
          profileDirty ||
          defaultsDirty ||
          bankDirty ||
          taxDirty ||
          accountDirty;

        if (!hasAnyDraft) {
          window.sessionStorage.removeItem(SETTINGS_DRAFT_STORAGE_KEY);
          return;
        }

        const payload: SettingsDraftPayload = {
          businessId: business.id,
          activeTab: nextTab,
        };
        if (profileDirty) payload.profileForm = nextProfile;
        if (defaultsDirty) payload.defaultsForm = nextDefaults;
        if (bankDirty) payload.newBank = nextNewBank;
        if (taxDirty) payload.newTax = nextNewTax;
        if (accountDirty) payload.fullName = nextFullName;

        window.sessionStorage.setItem(
          SETTINGS_DRAFT_STORAGE_KEY,
          JSON.stringify(payload)
        );
      } catch {
        // Ignore storage quota or private-mode errors
      }
    },
    [
      activeTab,
      business.id,
      defaultsForm,
      fullName,
      newBank,
      newTax,
      profileForm,
      savedDefaults,
      savedFullName,
      savedProfile,
    ]
  );

  const clearDraftSection = React.useCallback(
    (section: 'profileForm' | 'defaultsForm' | 'newBank' | 'newTax' | 'fullName') => {
      if (typeof window === 'undefined') return;
      try {
        const raw = window.sessionStorage.getItem(SETTINGS_DRAFT_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as SettingsDraftPayload;
        if (!parsed || parsed.businessId !== business.id) {
          window.sessionStorage.removeItem(SETTINGS_DRAFT_STORAGE_KEY);
          return;
        }
        delete parsed[section];
        const hasRemainingFormDraft = Boolean(
          parsed.profileForm ||
            parsed.defaultsForm ||
            parsed.newBank ||
            parsed.newTax ||
            parsed.fullName !== undefined
        );
        if (!hasRemainingFormDraft && (!parsed.activeTab || parsed.activeTab === 'profile')) {
          window.sessionStorage.removeItem(SETTINGS_DRAFT_STORAGE_KEY);
        } else if (!hasRemainingFormDraft) {
          // Clear unsaved draft completely on successful save
          window.sessionStorage.removeItem(SETTINGS_DRAFT_STORAGE_KEY);
        } else {
          window.sessionStorage.setItem(
            SETTINGS_DRAFT_STORAGE_KEY,
            JSON.stringify(parsed)
          );
        }
      } catch {
        // Ignore storage errors
      }
    },
    [business.id]
  );

  // Restore draft & active tab from sessionStorage on mount (e.g., after EN/ID toggle)
  React.useEffect(() => {
    if (draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    try {
      const raw = window.sessionStorage.getItem(SETTINGS_DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SettingsDraftPayload;
      if (!parsed || parsed.businessId !== business.id) return;

      if (isValidSettingsTab(parsed.activeTab)) {
        setActiveTab(parsed.activeTab);
      }
      if (parsed.profileForm) {
        setProfileForm((prev) => ({ ...prev, ...parsed.profileForm }));
      }
      if (parsed.defaultsForm) {
        setDefaultsForm((prev) => ({ ...prev, ...parsed.defaultsForm }));
      }
      if (parsed.newBank) {
        setNewBank((prev) => ({ ...prev, ...parsed.newBank }));
      }
      if (parsed.newTax) {
        setNewTax((prev) => ({ ...prev, ...parsed.newTax }));
      }
      if (typeof parsed.fullName === 'string') {
        setFullName(parsed.fullName);
      }
    } catch {
      // Ignore malformed draft
    }
  }, [business.id]);

  // Persist unsaved form edits and active tab to sessionStorage
  React.useEffect(() => {
    if (!draftHydratedRef.current) return;
    writeDraftToStorage();
  }, [writeDraftToStorage]);

  const currentYear = new Date().getFullYear();
  const previewNumber = `${(defaultsForm.invoice_prefix || 'INV').toUpperCase()}-${currentYear}-${String(
    business.next_invoice_seq
  ).padStart(4, '0')}`;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileBtnStatus('pending');
    const res = await updateBusinessProfileAction({
      name: profileForm.name.trim(),
      legal_name: profileForm.legal_name.trim() || null,
      email: profileForm.email.trim() || null,
      phone: profileForm.phone.trim() || null,
      npwp: profileForm.npwp.trim() || null,
      address_line1: profileForm.address_line1.trim() || null,
      address_line2: profileForm.address_line2.trim() || null,
      city: profileForm.city.trim() || null,
      province: profileForm.province.trim() || null,
      postal_code: profileForm.postal_code.trim() || null,
      country: profileForm.country.trim().toUpperCase() || 'ID',
    });
    setSavingProfile(false);

    if (res.ok) {
      const nextProfile = buildInitialProfileForm(res.business);
      setSavedProfile(nextProfile);
      setProfileForm(nextProfile);
      clearDraftSection('profileForm');
      flashStatus(setProfileBtnStatus, 'success');
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      flashStatus(setProfileBtnStatus, 'error');
      toast({
        title: isId ? 'Gagal menyimpan' : 'Could not save',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDefaults(true);
    setDefaultsBtnStatus('pending');
    const res = await updateInvoiceDefaultsAction({
      default_currency: defaultsForm.default_currency,
      payment_terms_days: Number(defaultsForm.payment_terms_days),
      invoice_prefix: defaultsForm.invoice_prefix.trim().toUpperCase() || 'INV',
      default_notes: defaultsForm.default_notes.trim() || null,
      default_terms: defaultsForm.default_terms.trim() || null,
    });
    setSavingDefaults(false);

    if (res.ok) {
      const nextDefaults = buildInitialDefaultsForm(res.business);
      setSavedDefaults(nextDefaults);
      setDefaultsForm(nextDefaults);
      clearDraftSection('defaultsForm');
      flashStatus(setDefaultsBtnStatus, 'success');
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      flashStatus(setDefaultsBtnStatus, 'error');
      toast({
        title: isId ? 'Gagal menyimpan' : 'Could not save',
        description: res.error,
        variant: 'error',
      });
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
          ? isId
            ? 'Pembayaran online diaktifkan di halaman invoice publik.'
            : 'Online payments enabled on public invoice pages.'
          : isId
            ? 'Pembayaran online dijeda. Detail transfer bank tetap ditampilkan.'
            : 'Online payments paused. Bank transfer details remain visible.',
        variant: 'success',
      });
      router.refresh();
    } else {
      setOnlineEnabled(!next);
      toast({
        title: isId ? 'Gagal memperbarui' : 'Update failed',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingBank(true);
    const res = await createBankAccountAction({
      bank_name: newBank.bank_name.trim(),
      account_name: newBank.account_name.trim(),
      account_number: newBank.account_number.trim(),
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
      clearDraftSection('newBank');
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({
        title: isId ? 'Gagal menambah rekening bank' : 'Could not add bank account',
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
      toast({
        title: isId ? 'Gagal memperbarui' : 'Update failed',
        description: res.error,
        variant: 'error',
      });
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
      toast({
        title: isId ? 'Rekening bank dihapus' : 'Bank account removed',
        variant: 'success',
      });
      router.refresh();
    } else {
      toast({
        title: isId ? 'Gagal menghapus' : 'Remove failed',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleAddTax = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingTax(true);
    const res = await createTaxRateAction({
      name: newTax.name.trim(),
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
      clearDraftSection('newTax');
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      toast({
        title: isId ? 'Gagal menambah tarif pajak' : 'Could not add tax rate',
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
      toast({
        title: isId ? 'Gagal memperbarui' : 'Update failed',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleDeleteTax = async (id: string) => {
    setBusyTaxId(id);
    const res = await deleteTaxRateAction(id);
    setBusyTaxId(null);

    if (res.ok) {
      setTaxRates((prev) => prev.filter((item) => item.id !== id));
      toast({
        title: isId ? 'Tarif pajak dihapus' : 'Tax rate removed',
        variant: 'success',
      });
      router.refresh();
    } else {
      toast({
        title: isId ? 'Gagal menghapus' : 'Remove failed',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccount(true);
    setAccountBtnStatus('pending');
    const trimmedName = fullName.trim();
    const res = await updateAccountAction({ full_name: trimmedName || null });
    setSavingAccount(false);

    if (res.ok) {
      setSavedFullName(trimmedName);
      setFullName(trimmedName);
      clearDraftSection('fullName');
      flashStatus(setAccountBtnStatus, 'success');
      toast({ title: t('saved'), variant: 'success' });
      router.refresh();
    } else {
      flashStatus(setAccountBtnStatus, 'error');
      toast({
        title: isId ? 'Gagal menyimpan' : 'Could not save',
        description: res.error,
        variant: 'error',
      });
    }
  };

  const handleSwitchLanguage = async (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    setSwitchingLocale(true);
    writeDraftToStorage({ activeTab });
    const res = await updateAccountAction({ locale: nextLocale });
    if (!res.ok) {
      setSwitchingLocale(false);
      toast({
        title: isId ? 'Gagal mengubah bahasa' : 'Could not switch language',
        description: res.error,
        variant: 'error',
      });
      return;
    }
    router.replace(pathname, { locale: nextLocale });
    setSwitchingLocale(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) return;
    if (newPassword.length < 8) {
      flashStatus(setPasswordBtnStatus, 'error');
      toast({
        title: isId
          ? 'Kata sandi minimal 8 karakter'
          : 'Password must be at least 8 characters',
        variant: 'error',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      flashStatus(setPasswordBtnStatus, 'error');
      toast({
        title: isId
          ? 'Konfirmasi kata sandi tidak cocok'
          : 'Passwords do not match',
        variant: 'error',
      });
      return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) return;

    setSavingPassword(true);
    setPasswordBtnStatus('pending');
    try {
      const { createBrowserClient } = await import('@supabase/ssr');
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        flashStatus(setPasswordBtnStatus, 'error');
        toast({
          title: isId ? 'Gagal menyimpan kata sandi' : 'Failed to save password',
          description: error.message,
          variant: 'error',
        });
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      flashStatus(setPasswordBtnStatus, 'success');
      toast({
        title: isId ? 'Kata sandi diperbarui' : 'Password updated',
        description: isId
          ? 'Sekarang kamu bisa masuk langsung dengan email dan kata sandi.'
          : 'You can now sign in directly with your email and password.',
        variant: 'success',
      });
    } catch {
      flashStatus(setPasswordBtnStatus, 'error');
      toast({
        title: isId ? 'Gagal menyimpan kata sandi' : 'Failed to save password',
        variant: 'error',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (typeof window !== 'undefined') {
        for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith('tagihin:draft:')) {
            window.sessionStorage.removeItem(k);
          }
        }
      }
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
    router.refresh();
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

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (isValidSettingsTab(value)) {
            setActiveTab(value);
          }
        }}
        className="w-full"
      >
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
                  {isId
                    ? 'Ditampilkan pada invoice, PDF, dan email kepada klien.'
                    : 'Appears on your invoices, PDFs, and client emails.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label={isId ? 'Nama bisnis' : 'Business name'}
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
                <Input
                  label={isId ? 'Nama badan usaha' : 'Legal name'}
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
                  label={isId ? 'Email bisnis' : 'Business email'}
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="billing@studio.id"
                />
                <Input
                  label={isId ? 'Telepon' : 'Phone'}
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
                hint={
                  isId
                    ? '15–16 digit (opsional)'
                    : '15–16 digits (optional)'
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label={isId ? 'Alamat baris 1' : 'Address line 1'}
                  value={profileForm.address_line1}
                  onChange={(e) =>
                    setProfileForm((p) => ({
                      ...p,
                      address_line1: e.target.value,
                    }))
                  }
                />
                <Input
                  label={isId ? 'Alamat baris 2' : 'Address line 2'}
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
                  label={isId ? 'Kota' : 'City'}
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, city: e.target.value }))
                  }
                />
                <Input
                  label={isId ? 'Provinsi' : 'Province'}
                  value={profileForm.province}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, province: e.target.value }))
                  }
                />
                <Input
                  label={isId ? 'Kode pos' : 'Postal code'}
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
                <ParticleButton
                  type="submit"
                  variant="primary"
                  size="md"
                  status={profileBtnStatus}
                  disabled={savingProfile}
                  pendingLabel={isId ? 'Menyimpan…' : 'Saving…'}
                  successLabel={isId ? 'Tersimpan' : 'Saved'}
                  errorLabel={isId ? 'Coba lagi' : 'Try again'}
                >
                  {t('save')}
                </ParticleButton>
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
                  {isId
                    ? 'Terisi otomatis setiap kali kamu membuat invoice baru.'
                    : 'Pre-filled whenever you start a new invoice.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Select
                  label={isId ? 'Mata uang bawaan' : 'Default currency'}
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
                  label={
                    isId ? 'Jatuh tempo bawaan (hari)' : 'Payment terms (days)'
                  }
                  value={String(defaultsForm.payment_terms_days)}
                  onChange={(e) =>
                    setDefaultsForm((p) => ({
                      ...p,
                      payment_terms_days: Number(e.target.value),
                    }))
                  }
                />

                <Input
                  label={isId ? 'Awalan nomor invoice' : 'Invoice prefix'}
                  maxLength={10}
                  value={defaultsForm.invoice_prefix}
                  onChange={(e) =>
                    setDefaultsForm((p) => ({
                      ...p,
                      invoice_prefix: e.target.value.toUpperCase(),
                    }))
                  }
                  hint={
                    isId
                      ? `Berikutnya: ${previewNumber}`
                      : `Next: ${previewNumber}`
                  }
                />
              </div>

              <Textarea
                label={isId ? 'Catatan bawaan' : 'Default notes'}
                rows={3}
                value={defaultsForm.default_notes}
                onChange={(e) =>
                  setDefaultsForm((p) => ({
                    ...p,
                    default_notes: e.target.value,
                  }))
                }
                placeholder={
                  isId
                    ? 'Terima kasih telah bekerja sama dengan kami.'
                    : 'Thank you for working with us.'
                }
              />

              <Textarea
                label={
                  isId ? 'Ketentuan pembayaran bawaan' : 'Default payment terms'
                }
                rows={3}
                value={defaultsForm.default_terms}
                onChange={(e) =>
                  setDefaultsForm((p) => ({
                    ...p,
                    default_terms: e.target.value,
                  }))
                }
                placeholder={
                  isId
                    ? 'Pembayaran jatuh tempo dalam 14 hari melalui transfer bank, QRIS, atau Virtual Account.'
                    : 'Payment due within 14 days via bank transfer, QRIS, or Virtual Account.'
                }
              />

              <div className="flex justify-end pt-2">
                <ParticleButton
                  type="submit"
                  variant="primary"
                  size="md"
                  status={defaultsBtnStatus}
                  disabled={savingDefaults}
                  pendingLabel={isId ? 'Menyimpan…' : 'Saving…'}
                  successLabel={isId ? 'Tersimpan' : 'Saved'}
                  errorLabel={isId ? 'Coba lagi' : 'Try again'}
                >
                  {t('save')}
                </ParticleButton>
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
                  {isId ? 'Pembayaran online' : 'Online payments'}
                </h2>
                <p className="mt-1 text-[14px] leading-[1.5] text-[#6b6f7a]">
                  {isId
                    ? 'Izinkan klien membayar invoice IDR secara online melalui Xendit (QRIS, Virtual Account, OVO, DANA, kartu) dan mata uang asing via Stripe Checkout.'
                    : 'Allow clients to pay IDR invoices online with Xendit (QRIS, Virtual Accounts, OVO, DANA, cards) and international currencies via Stripe Checkout.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={onlineEnabled}
                aria-label={
                  isId
                    ? 'Aktifkan atau nonaktifkan pembayaran online'
                    : 'Toggle online payments'
                }
                disabled={togglingOnline}
                onClick={handleToggleOnline}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                  onlineEnabled ? 'bg-[#17191c]' : 'bg-[#d4d5d8]'
                }`}
              >
                <span
                  className={`steep-switch-thumb inline-block h-6 w-6 transform rounded-full bg-white transition-transform duration-150 ${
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
                {isId ? 'Rekening bank' : 'Bank accounts'}
              </h2>
              <p className="mt-1 text-[14px] text-[#6b6f7a]">
                {isId
                  ? 'Ditampilkan pada PDF invoice dan halaman pembayaran publik untuk transfer langsung.'
                  : 'Shown on invoice PDFs and public payment pages for direct transfers.'}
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
                          {isId ? 'Jadikan bawaan' : 'Set default'}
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
                  label={isId ? 'Nama bank' : 'Bank name'}
                  value={newBank.bank_name}
                  onChange={(e) =>
                    setNewBank((p) => ({ ...p, bank_name: e.target.value }))
                  }
                  placeholder="BCA"
                  required
                />
                <Input
                  label={isId ? 'Nama pemilik rekening' : 'Account holder'}
                  value={newBank.account_name}
                  onChange={(e) =>
                    setNewBank((p) => ({ ...p, account_name: e.target.value }))
                  }
                  placeholder="Winston Juliand"
                  required
                />
                <Input
                  label={isId ? 'Nomor rekening' : 'Account number'}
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
                  <span>
                    {isId
                      ? 'Gunakan sebagai rekening bank bawaan'
                      : 'Use as default bank account'}
                  </span>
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
                {isId
                  ? 'Atur pajak tambahan (seperti PPN 11%) dan pajak potong (seperti PPh 23).'
                  : 'Configure additive taxes (such as PPN 11%) and withholding taxes (such as PPh 23).'}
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
                        {tax.is_withholding
                          ? isId
                            ? 'Pajak potong'
                            : 'Withholding'
                          : isId
                            ? 'Tambahan'
                            : 'Additive'}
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
                        {tax.is_default
                          ? isId
                            ? 'Hapus bawaan'
                            : 'Unset default'
                          : isId
                            ? 'Jadikan bawaan'
                            : 'Set default'}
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
                  label={isId ? 'Nama pajak' : 'Tax name'}
                  value={newTax.name}
                  onChange={(e) =>
                    setNewTax((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder={isId ? 'PPN 12% atau PPh 23' : 'PPN 12% or PPh 23'}
                  required
                />
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  label={isId ? 'Tarif (%)' : 'Rate (%)'}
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
                  {isId
                    ? 'Detail pribadi dan bahasa ruang kerja.'
                    : 'Personal details and workspace language.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label={isId ? 'Nama lengkap' : 'Full name'}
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
                    {isId ? 'Bahasa antarmuka' : 'Interface language'}
                  </p>
                  <p className="text-[13px] text-[#6b6f7a]">
                    {isId
                      ? 'Ganti bahasa Tagihin antara English dan Bahasa Indonesia.'
                      : 'Switch Tagihin between English and Bahasa Indonesia.'}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label={isId ? 'Bahasa' : 'Language'}
                  className="inline-flex items-center rounded-full bg-[#f2f2f3] p-1"
                >
                  {(['en', 'id'] as const).map((code) => {
                    const active = locale === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={active}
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
                <ParticleButton
                  type="submit"
                  variant="primary"
                  size="md"
                  status={accountBtnStatus}
                  disabled={savingAccount}
                  pendingLabel={isId ? 'Menyimpan…' : 'Saving…'}
                  successLabel={isId ? 'Tersimpan' : 'Saved'}
                  errorLabel={isId ? 'Coba lagi' : 'Try again'}
                >
                  {t('save')}
                </ParticleButton>
              </div>
            </form>
          </Card>

          {!isDemo && (
            <Card variant="neutral" padding="lg">
              <form onSubmit={handleUpdatePassword} className="space-y-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#17191c]">
                    <KeyRound className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                  <div>
                    <h2 className="text-[20px] font-[450] text-[#17191c]">
                      {isId ? 'Kata sandi akun' : 'Account password'}
                    </h2>
                    <p className="mt-1 text-[14px] text-[#6b6f7a]">
                      {isId
                        ? 'Atur atau ubah kata sandi agar kamu bisa masuk langsung tanpa menunggu tautan email.'
                        : 'Set or update a password so you can sign in directly without waiting for a magic link.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="relative">
                    <Input
                      type={showNewPassword ? 'text' : 'password'}
                      label={isId ? 'Kata sandi baru' : 'New password'}
                      placeholder="Min. 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      aria-label={
                        showNewPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-3 top-[38px] inline-flex h-8 w-8 items-center justify-center rounded-full text-[#777b86] hover:bg-[#f2f2f3] hover:text-[#17191c] cursor-pointer"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>
                  <Input
                    type={showNewPassword ? 'text' : 'password'}
                    label={
                      isId ? 'Konfirmasi kata sandi' : 'Confirm password'
                    }
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>

                <div className="flex justify-end">
                  <ParticleButton
                    type="submit"
                    variant="ghost"
                    size="sm"
                    status={passwordBtnStatus}
                    disabled={savingPassword}
                    pendingLabel={isId ? 'Menyimpan…' : 'Saving…'}
                    successLabel={isId ? 'Diperbarui' : 'Updated'}
                    errorLabel={isId ? 'Gagal' : 'Try again'}
                  >
                    {isId ? 'Simpan kata sandi' : 'Save password'}
                  </ParticleButton>
                </div>
              </form>
            </Card>
          )}

          {isDemo && (
            <Card variant="peach" padding="md">
              <p className="text-[15px] font-[480] text-[#5d2a1a]">
                {isId ? 'Mode demo sedang aktif' : 'Demo mode is active'}
              </p>
              <p className="mt-1 text-[14px] leading-[1.5] text-[#5d2a1a]/85">
                {isId ? (
                  <>
                    Kamu sedang menjelajahi Tagihin dengan data Winston Studio
                    yang tersimpan lokal. Tambahkan kunci Supabase di{' '}
                    <code className="font-mono text-[13px]">.env.local</code>{' '}
                    kapan saja untuk beralih ke Postgres dan Auth asli.
                  </>
                ) : (
                  <>
                    You are exploring Tagihin with pre-populated Winston Studio
                    data stored locally. Add your Supabase keys in{' '}
                    <code className="font-mono text-[13px]">.env.local</code>{' '}
                    anytime to switch to live Postgres and Auth.
                  </>
                )}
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
                  {isId
                    ? 'Akhiri sesi aktif kamu di browser ini.'
                    : 'End your current session on this browser.'}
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
