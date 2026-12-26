'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const COOKIE_CONSENT_STORAGE_KEY = 'tagihin-cookie-consent';
export const COOKIE_CONSENT_CHANGE_EVENT = 'tagihin:cookie-consent-change';
export const COOKIE_SETTINGS_OPEN_EVENT = 'tagihin:open-cookie-settings';

export interface CookieConsentPreference {
  version: 1;
  essential: true;
  analytics: boolean;
  updatedAt: string;
}

export function readCookieConsent(): CookieConsentPreference | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreference>;
    if (
      parsed &&
      parsed.version === 1 &&
      parsed.essential === true &&
      typeof parsed.analytics === 'boolean' &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        version: 1,
        essential: true,
        analytics: parsed.analytics,
        updatedAt: parsed.updatedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function detectLocale(pathname: string | null): 'en' | 'id' {
  if (pathname && (pathname === '/id' || pathname.startsWith('/id/'))) {
    return 'id';
  }
  if (typeof window !== 'undefined') {
    if (
      window.location.pathname === '/id' ||
      window.location.pathname.startsWith('/id/')
    ) {
      return 'id';
    }
    const htmlLang = document.documentElement.lang?.toLowerCase() ?? '';
    if (htmlLang.startsWith('id')) {
      return 'id';
    }
    if (document.querySelector('[lang="id"]')) {
      return 'id';
    }
  }
  return 'en';
}

const COPY = {
  en: {
    bannerAriaLabel: 'Cookie preferences notice',
    bannerTitle: 'Cookies & privacy',
    bannerBody:
      'Tagihin uses essential storage to keep sessions and preferences working. With your permission, we also enable privacy-friendly Vercel Web Analytics.',
    acceptAll: 'Accept all',
    essentialOnly: 'Essential only',
    customize: 'Customize',
    privacyLink: 'Privacy Policy',
    modalTitle: 'Cookie preferences',
    modalSubtitle:
      'Choose which optional cookies or telemetry may run. Essential storage is always active so sign-in, language, and theme preferences work reliably.',
    essentialTitle: 'Essential cookies & storage',
    essentialBadge: 'Always active',
    essentialDesc:
      'Required for Supabase authentication sessions, security checks, theme/locale preferences, and remembering your consent choice.',
    analyticsTitle: 'Vercel Web Analytics',
    analyticsDesc:
      'Aggregated, privacy-friendly pageview counts to help us understand which pages are useful. Loaded only when enabled.',
    analyticsToggleLabel: 'Toggle Vercel Web Analytics',
    savePreferences: 'Save preferences',
    closeModal: 'Close cookie preferences',
    privacyHref: '/privacy',
  },
  id: {
    bannerAriaLabel: 'Pemberitahuan preferensi cookie',
    bannerTitle: 'Cookie & privasi',
    bannerBody:
      'Tagihin menggunakan penyimpanan esensial agar sesi dan preferensi tetap berjalan. Dengan izin kamu, kami juga mengaktifkan Vercel Web Analytics yang ramah privasi.',
    acceptAll: 'Terima semua',
    essentialOnly: 'Hanya esensial',
    customize: 'Atur preferensi',
    privacyLink: 'Kebijakan Privasi',
    modalTitle: 'Preferensi cookie',
    modalSubtitle:
      'Pilih cookie atau analitik opsional yang boleh berjalan. Penyimpanan esensial selalu aktif agar sesi masuk, bahasa, dan tema berfungsi dengan baik.',
    essentialTitle: 'Cookie & penyimpanan esensial',
    essentialBadge: 'Selalu aktif',
    essentialDesc:
      'Diperlukan untuk sesi autentikasi Supabase, perlindungan keamanan, preferensi tema/bahasa, serta menyimpan pilihan persetujuanmu.',
    analyticsTitle: 'Vercel Web Analytics',
    analyticsDesc:
      'Statistik kunjungan halaman agregat yang ramah privasi untuk memahami halaman yang bermanfaat. Hanya dimuat jika diaktifkan.',
    analyticsToggleLabel: 'Aktifkan atau nonaktifkan Vercel Web Analytics',
    savePreferences: 'Simpan preferensi',
    closeModal: 'Tutup preferensi cookie',
    privacyHref: '/id/privacy',
  },
} as const;

export function CookieConsentBanner() {
  const pathname = usePathname();
  const [locale, setLocale] = React.useState<'en' | 'id'>('en');
  const [mounted, setMounted] = React.useState(false);
  const [hasStoredConsent, setHasStoredConsent] = React.useState(true);
  const [showBanner, setShowBanner] = React.useState(false);
  const [showModal, setShowModal] = React.useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState(false);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    setLocale(detectLocale(pathname));
  }, [pathname]);

  React.useEffect(() => {
    const existing = readCookieConsent();
    if (existing) {
      setHasStoredConsent(true);
      setAnalyticsEnabled(existing.analytics);
      setShowBanner(false);
    } else {
      setHasStoredConsent(false);
      setAnalyticsEnabled(false);
      setShowBanner(true);
    }
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const handleOpenSettings = () => {
      const existing = readCookieConsent();
      setAnalyticsEnabled(existing ? existing.analytics : false);
      setShowModal(true);
    };

    window.addEventListener(COOKIE_SETTINGS_OPEN_EVENT, handleOpenSettings);
    return () => {
      window.removeEventListener(
        COOKIE_SETTINGS_OPEN_EVENT,
        handleOpenSettings
      );
    };
  }, []);

  React.useEffect(() => {
    if (!showModal) return;

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowModal(false);
        if (!hasStoredConsent) {
          setShowBanner(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showModal, hasStoredConsent]);

  const saveConsent = React.useCallback((analytics: boolean) => {
    const detail: CookieConsentPreference = {
      version: 1,
      essential: true,
      analytics,
      updatedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify(detail)
      );
    } catch {
      // Ignore storage failures in private/restricted browsers
    }

    window.dispatchEvent(
      new CustomEvent<CookieConsentPreference>(COOKIE_CONSENT_CHANGE_EVENT, {
        detail,
      })
    );

    setAnalyticsEnabled(analytics);
    setHasStoredConsent(true);
    setShowBanner(false);
    setShowModal(false);
  }, []);

  const handleCloseModal = () => {
    setShowModal(false);
    if (!hasStoredConsent) {
      setShowBanner(true);
    }
  };

  if (!mounted || (!showBanner && !showModal)) {
    return null;
  }

  const copy = COPY[locale];

  return (
    <>
      {/* Floating bottom-left consent card (never overlaps bottom-right ThemeToggle) */}
      {showBanner && !showModal && (
        <aside
          role="region"
          aria-label={copy.bannerAriaLabel}
          className="steep-no-print fixed bottom-5 left-4 right-20 z-40 sm:left-6 sm:right-auto sm:max-w-[440px]"
        >
          <div className="rounded-[20px] border border-[#ececec] bg-white p-5 text-[#17191c] shadow-[var(--shadow-subtle-2)]">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f2f2f3] text-[#17191c]"
              >
                <Cookie className="h-4 w-4" strokeWidth={1.6} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-[500] leading-[1.3] text-[#17191c]">
                  {copy.bannerTitle}
                </p>
                <p className="mt-1.5 text-[13px] leading-[1.5] text-[#6b6f7a]">
                  {copy.bannerBody}{' '}
                  <NextLink
                    href={copy.privacyHref}
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    {copy.privacyLink}
                  </NextLink>
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => saveConsent(true)}
              >
                {copy.acceptAll}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => saveConsent(false)}
              >
                {copy.essentialOnly}
              </Button>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  setShowBanner(false);
                  setShowModal(true);
                }}
              >
                {copy.customize}
              </Button>
            </div>
          </div>
        </aside>
      )}

      {/* Accessible Cookie Preferences Modal */}
      {showModal && (
        <div
          className="steep-no-print fixed inset-0 z-50 flex items-center justify-center bg-[#17191c]/24 p-4 backdrop-blur-[2px]"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-preferences-title"
            aria-describedby="cookie-preferences-desc"
            className="w-full max-w-[500px] rounded-[24px] border border-[#ececec] bg-white p-6 text-[#17191c] shadow-[var(--shadow-subtle-3)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f2f2f3] text-[#17191c]"
                >
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <h2
                  id="cookie-preferences-title"
                  className="text-[20px] font-[500] leading-[1.25] tracking-[-0.01em] text-[#17191c]"
                >
                  {copy.modalTitle}
                </h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                aria-label={copy.closeModal}
                onClick={handleCloseModal}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6b6f7a] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <p
              id="cookie-preferences-desc"
              className="mt-3 text-[14px] leading-[1.55] text-[#6b6f7a]"
            >
              {copy.modalSubtitle}{' '}
              <NextLink
                href={copy.privacyHref}
                onClick={handleCloseModal}
                className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
              >
                {copy.privacyLink}
              </NextLink>
            </p>

            <div className="mt-5 space-y-3">
              {/* Essential category */}
              <div className="rounded-[16px] border border-[#ececec] bg-[#fafafb] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[15px] font-[500] text-[#17191c]">
                    {copy.essentialTitle}
                  </p>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[#f2f2f3] px-2.5 py-0.5 text-[12px] font-[450] text-[#6b6f7a]">
                    {copy.essentialBadge}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-[1.5] text-[#6b6f7a]">
                  {copy.essentialDesc}
                </p>
              </div>

              {/* Vercel Web Analytics category */}
              <div className="rounded-[16px] border border-[#ececec] bg-[#fafafb] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p
                    id="analytics-cookie-label"
                    className="text-[15px] font-[500] text-[#17191c]"
                  >
                    {copy.analyticsTitle}
                  </p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={analyticsEnabled}
                    aria-labelledby="analytics-cookie-label"
                    aria-label={copy.analyticsToggleLabel}
                    onClick={() => setAnalyticsEnabled((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      analyticsEnabled ? 'bg-[#17191c]' : 'bg-[#d4d5d8]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`steep-switch-thumb inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        analyticsEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                <p className="mt-1.5 text-[13px] leading-[1.5] text-[#6b6f7a]">
                  {copy.analyticsDesc}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="subtle"
                size="sm"
                onClick={() => saveConsent(false)}
              >
                {copy.essentialOnly}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => saveConsent(analyticsEnabled)}
              >
                {copy.savePreferences}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => saveConsent(true)}
              >
                {copy.acceptAll}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
