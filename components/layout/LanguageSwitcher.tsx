'use client';

import * as React from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import type { Locale } from '@/lib/types';

export interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const handleSwitch = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    const search =
      typeof window !== 'undefined' ? window.location.search : '';
    const target = search ? `${pathname}${search}` : pathname;
    startTransition(() => {
      router.replace(target, { locale: nextLocale });
    });
  };

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        'inline-flex items-center rounded-full bg-[#f2f2f3] p-0.5 text-[13px]',
        isPending && 'opacity-70',
        className
      )}
    >
      {(['en', 'id'] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => handleSwitch(code)}
            aria-pressed={active}
            className={cn(
              'h-7 rounded-full px-2.5 uppercase tracking-[0.02em] transition-all duration-150 cursor-pointer',
              active
                ? 'bg-white text-[#17191c] font-[450] shadow-[var(--shadow-subtle)]'
                : 'text-[#6b6f7a] hover:text-[#17191c]'
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
