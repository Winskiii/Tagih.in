'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Menu, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { GlowEffect } from '@/components/core/glow-effect';
import { Logo } from '@/components/ui/Logo';
import { buttonStyles } from '@/components/ui/Button';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { cn } from '@/lib/utils';

export function MarketingNav() {
  const t = useTranslations('nav');
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const menuButtonRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navLinks: Array<{ href: string; label: string; external?: boolean }> = [
    { href: '/create', label: t('createInvoice') },
    { href: '/payments', label: t('localPayments') },
    { href: '/i/demo-inv-2026-0042', label: t('sampleInvoice'), external: true },
    { href: '/pricing', label: t('pricing') },
  ];

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-colors duration-200',
        scrolled
          ? 'border-b border-[#ececec] bg-white/95 backdrop-blur-sm'
          : 'border-b border-transparent bg-transparent'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-10">
        <Link href="/" className="shrink-0" aria-label="Tagihin home">
          <Logo size="md" />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 md:flex"
        >
          {navLinks.map((item) =>
            item.external ? (
              <NextLink
                key={item.href}
                href={item.href}
                className="py-0.5 text-[15.5px] font-normal text-[#17191c] transition-colors hover:text-[#777b86]"
              >
                {item.label}
              </NextLink>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="py-0.5 text-[15.5px] font-normal text-[#17191c] transition-colors hover:text-[#777b86]"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <LanguageSwitcher />
          <Link
            href="/login"
            className="text-[15.5px] font-normal text-[#17191c] underline-offset-4 hover:underline whitespace-nowrap"
          >
            {t('signIn')} →
          </Link>
          <div className="relative inline-flex">
            <GlowEffect
              colors={[
                '#FF3B30',
                '#FF9500',
                '#FFCC00',
                '#34C759',
                '#00C7BE',
                '#007AFF',
                '#AF52DE',
                '#FF2D55',
              ]}
              mode="rotate"
              blur="soft"
              duration={3}
              scale={0.96}
              className="rounded-full opacity-80"
            />
            <Link
              href="/create"
              className={buttonStyles({
                variant: 'primary',
                size: 'md',
                className: 'relative ring-1 ring-white/15',
              })}
            >
              {t('getStarted')}
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher />
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#17191c] hover:bg-[#f2f2f3] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#ececec] bg-white px-6 pb-6 pt-4 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-3">
            {navLinks.map((item) =>
              item.external ? (
                <NextLink
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 text-[17px] text-[#17191c]"
                >
                  {item.label}
                </NextLink>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 text-[17px] text-[#17191c]"
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>
          <div className="mt-5 flex flex-col gap-3 border-t border-[#ececec] pt-5">
            <Link
              href="/create"
              onClick={() => setMobileOpen(false)}
              className={buttonStyles({
                variant: 'primary',
                size: 'md',
                className: 'w-full',
              })}
            >
              {t('getStarted')}
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className={buttonStyles({
                variant: 'ghost',
                size: 'md',
                className: 'w-full',
              })}
            >
              {t('signIn')} →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
