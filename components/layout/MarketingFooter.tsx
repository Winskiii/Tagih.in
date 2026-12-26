'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { COOKIE_SETTINGS_OPEN_EVENT } from '@/components/compliance/CookieConsentBanner';

export function MarketingFooter() {
  const tNav = useTranslations('nav');
  const tBrand = useTranslations('brand');
  const locale = useLocale();
  const isId = locale === 'id';

  const openCookieSettings = () => {
    window.dispatchEvent(new Event(COOKIE_SETTINGS_OPEN_EVENT));
  };

  return (
    <footer className="border-t border-[#ececec] bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 md:py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" aria-label="Tagihin home">
              <Logo size="md" />
            </Link>
            <p className="mt-3 max-w-xs text-[15px] leading-[1.5] text-[#777b86]">
              {tBrand('tagline')}
            </p>
            <div className="mt-6">
              <LanguageSwitcher />
            </div>

            {/* Business & Operator Imprint */}
            <div className="mt-6 rounded-[16px] border border-[#ececec] bg-[#fafafb] p-4 text-[13px] leading-[1.55] text-[#6b6f7a]">
              <p className="font-[500] text-[#17191c]">
                {isId ? 'Detail Penyelenggara' : 'Operator & Business Details'}
              </p>
              <p className="mt-1">
                Tagihin™ —{' '}
                {isId
                  ? 'Dibangun & dioperasikan oleh Winston Juliand'
                  : 'Built & operated by Winston Juliand'}
              </p>
              <p>
                {isId ? 'Yurisdiksi:' : 'Jurisdiction:'} Jakarta, Indonesia ·{' '}
                <a
                  href="mailto:hello@tagihin.id"
                  className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                >
                  hello@tagihin.id
                </a>
              </p>
              <p className="mt-1.5 text-[12px] text-[#777b86]">
                {isId
                  ? 'Tagihin adalah perangkat lunak penagihan (invoicing), bukan bank berlisensi, lembaga pembayaran, maupun konsultan pajak.'
                  : 'Tagihin is an invoicing software tool, not a licensed bank, payment institution, or certified tax consultant.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="text-[14px] text-[#979799]">{tNav('product')}</p>
              <ul className="mt-4 space-y-3 text-[15px] text-[#777b86]">
                <li>
                  <Link href="/create" className="hover:text-[#17191c]">
                    {tNav('createInvoice')}
                  </Link>
                </li>
                <li>
                  <Link href="/#features" className="hover:text-[#17191c]">
                    {tNav('product')}
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="hover:text-[#17191c]">
                    {tNav('pricing')}
                  </Link>
                </li>
                <li>
                  <NextLink
                    href="/i/demo-inv-2026-0042"
                    className="hover:text-[#17191c]"
                  >
                    {isId ? 'Contoh invoice' : 'Sample invoice'}
                  </NextLink>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[14px] text-[#979799]">
                {isId ? 'Ruang kerja' : 'Workspace'}
              </p>
              <ul className="mt-4 space-y-3 text-[15px] text-[#777b86]">
                <li>
                  <Link href="/app/dashboard" className="hover:text-[#17191c]">
                    {tNav('dashboard')}
                  </Link>
                </li>
                <li>
                  <Link href="/app/invoices" className="hover:text-[#17191c]">
                    {tNav('invoices')}
                  </Link>
                </li>
                <li>
                  <Link href="/app/clients" className="hover:text-[#17191c]">
                    {tNav('clients')}
                  </Link>
                </li>
                <li>
                  <Link href="/onboarding" className="hover:text-[#17191c]">
                    Onboarding
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[14px] text-[#979799]">{tNav('resources')}</p>
              <ul className="mt-4 space-y-3 text-[15px] text-[#777b86]">
                <li>
                  <Link href="/login" className="hover:text-[#17191c]">
                    {tNav('signIn')}
                  </Link>
                </li>
                <li>
                  <Link href="/dev/ui" className="hover:text-[#17191c]">
                    {isId ? 'Sistem desain' : 'Design system'}
                  </Link>
                </li>
                <li>
                  <Link href="/app/settings" className="hover:text-[#17191c]">
                    {tNav('settings')}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-[#17191c]">
                    {tNav('privacy')}
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[#17191c]">
                    {tNav('terms')}
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openCookieSettings}
                    className="text-left transition-colors hover:text-[#17191c] cursor-pointer"
                  >
                    {tNav('cookiePreferences')}
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#ececec] pt-6 text-[14px] text-[#6b6f7a] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>© {new Date().getFullYear()} Tagihin™ — Built by Winston Juliand.</p>
            <nav aria-label="Legal" className="flex flex-wrap items-center gap-4">
              <Link
                href="/privacy"
                className="transition-colors hover:text-[#17191c]"
              >
                {tNav('privacy')}
              </Link>
              <Link
                href="/terms"
                className="transition-colors hover:text-[#17191c]"
              >
                {tNav('terms')}
              </Link>
              <button
                type="button"
                onClick={openCookieSettings}
                className="transition-colors hover:text-[#17191c] cursor-pointer"
              >
                {tNav('cookiePreferences')}
              </button>
            </nav>
          </div>
          <p>IDR (Rupiah) · Xendit QRIS &amp; Virtual Account</p>
        </div>
      </div>
    </footer>
  );
}
