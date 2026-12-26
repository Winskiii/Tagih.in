'use client';

import * as React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  LayoutGrid,
  FileText,
  Users,
  Settings,
  Plus,
  LogOut,
  Sliders,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { GlowEffect } from '@/components/core/glow-effect';
import { Logo } from '@/components/ui/Logo';
import { Avatar, getInitials } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { buttonStyles } from '@/components/ui/Button';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { cn } from '@/lib/utils';

export interface AppShellProps {
  children: React.ReactNode;
  businessName?: string;
  userName?: string;
  userEmail?: string;
  isDemoMode?: boolean;
}

export function AppShell({
  children,
  businessName = 'Winston Studio',
  userName = 'Winston Juliand',
  userEmail = 'winston@tagihin.id',
  isDemoMode,
}: AppShellProps) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = React.useState(false);
  const [navigatingTo, setNavigatingTo] = React.useState<string | null>(null);

  const demoActive =
    typeof isDemoMode === 'boolean'
      ? isDemoMode
      : !process.env.NEXT_PUBLIC_SUPABASE_URL;

  React.useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  React.useEffect(() => {
    if (!navigatingTo) return;
    const timer = window.setTimeout(() => setNavigatingTo(null), 6000);
    return () => window.clearTimeout(timer);
  }, [navigatingTo]);

  const handleNavClick = React.useCallback(
    (href: string, event: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      if (pathname === href) {
        return;
      }
      setNavigatingTo(href);
    },
    [pathname]
  );

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    {
      href: '/app/dashboard',
      label: t('dashboard'),
      icon: LayoutGrid,
      matches: (p: string) => p === '/app/dashboard' || p === '/app',
    },
    {
      href: '/app/invoices',
      label: t('invoices'),
      icon: FileText,
      matches: (p: string) => p.startsWith('/app/invoices'),
    },
    {
      href: '/app/clients',
      label: t('clients'),
      icon: Users,
      matches: (p: string) => p.startsWith('/app/clients'),
    },
    {
      href: '/app/settings',
      label: t('settings'),
      icon: Settings,
      matches: (p: string) => p.startsWith('/app/settings'),
    },
  ];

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
      // Ignore sign-out errors in demo mode
    }
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      {/* Subtle Top Route-Transition Progress Pulse */}
      {navigatingTo && (
        <div
          role="progressbar"
          aria-label="Navigating"
          aria-busy="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-[#ececec]/80 dark:bg-white/10"
        >
          <div className="h-full w-2/3 animate-pulse rounded-r-full bg-[#17191c] transition-all duration-300 dark:bg-[#f2f2f3]" />
        </div>
      )}

      {/* Top Bar */}
      <header
        className={cn(
          'sticky top-0 z-30 w-full transition-colors duration-200',
          scrolled
            ? 'border-b border-[#ececec] bg-white/95 backdrop-blur-sm'
            : 'border-b border-transparent bg-white'
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-18 sm:gap-4 sm:px-6 lg:px-10">
          {/* Left: Logo + Demo indicator */}
          <div className="flex items-center gap-3">
            <Link
              href="/app/dashboard"
              prefetch={true}
              onClick={(e) => handleNavClick('/app/dashboard', e)}
              className="shrink-0"
              aria-label="Tagihin dashboard"
            >
              <Logo size="md" />
            </Link>
            {demoActive && (
              <Badge
                variant="neutral"
                className="hidden sm:inline-flex text-[12px] h-6 px-2.5 text-[#6b6f7a]"
              >
                {t('demoBadge')}
              </Badge>
            )}
          </div>

          {/* Center: Desktop Nav Links (No Sidebar) */}
          <nav
            aria-label="App navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {navItems.map((item) => {
              const active = item.matches(pathname);
              const pending = navigatingTo === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={(e) => handleNavClick(item.href, e)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative py-1 text-[16px] transition-colors',
                    active || pending
                      ? 'font-[450] text-[#17191c]'
                      : 'font-normal text-[#777b86] hover:text-[#17191c]'
                  )}
                >
                  {item.label}
                  {(active || pending) && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-0 -bottom-1 h-[1.5px] rounded-full bg-[#17191c]',
                        pending && !active && 'opacity-50 animate-pulse'
                      )}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Language + New Invoice + Avatar Menu */}
          <div className="flex items-center gap-3">
            <LanguageSwitcher className="hidden sm:inline-flex" />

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
                className="rounded-full opacity-85"
              />
              <Link
                href="/app/invoices/new"
                prefetch={true}
                onClick={(e) => handleNavClick('/app/invoices/new', e)}
                className={buttonStyles({
                  variant: 'primary',
                  size: 'sm',
                  className:
                    'relative h-10 px-4 text-[14px] sm:text-[15px] ring-1 ring-white/15',
                })}
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">{t('newInvoice')}</span>
                <span className="sm:hidden">New</span>
              </Link>
            </div>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-opacity hover:opacity-85 cursor-pointer"
                >
                  <Avatar
                    initials={getInitials(userName)}
                    tint="mist"
                    size="md"
                  />
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 w-60 rounded-[20px] border border-[#ececec] bg-white p-2 text-[#17191c] shadow-[var(--shadow-subtle)] focus:outline-none"
                >
                  <div className="border-b border-[#ececec] px-3 py-2.5">
                    <p className="truncate text-[14px] font-[480] text-[#17191c]">
                      {businessName}
                    </p>
                    <p className="truncate text-[13px] text-[#6b6f7a]">
                      {userEmail}
                    </p>
                  </div>

                  <div className="py-1">
                    <DropdownMenu.Item asChild>
                      <Link
                        href="/app/settings"
                        prefetch={true}
                        onClick={(e) => handleNavClick('/app/settings', e)}
                        className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] focus:bg-[#f2f2f3]"
                      >
                        <Sliders className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} aria-hidden="true" />
                        {t('settings')}
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link
                        href="/onboarding"
                        className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] focus:bg-[#f2f2f3]"
                      >
                        <Sparkles className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} aria-hidden="true" />
                        Business setup
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link
                        href="/"
                        className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] focus:bg-[#f2f2f3]"
                      >
                        <ExternalLink className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} aria-hidden="true" />
                        Marketing site
                      </Link>
                    </DropdownMenu.Item>
                  </div>

                  <div className="border-t border-[#ececec] pt-1">
                    <DropdownMenu.Item
                      onSelect={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] focus:bg-[#f2f2f3] cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} aria-hidden="true" />
                      {t('signOut')}
                    </DropdownMenu.Item>
                  </div>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-[1200px] px-4 pb-28 pt-6 focus:outline-none sm:px-6 sm:pt-8 lg:px-10 lg:pb-16"
      >
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#ececec] bg-white lg:hidden"
      >
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.matches(pathname);
            const pending = navigatingTo === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={(e) => handleNavClick(item.href, e)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[58px] flex-col items-center justify-center gap-1 px-2 py-2 text-[12px] transition-colors active:scale-[0.97] motion-reduce:active:scale-100',
                  active || pending
                    ? 'font-[450] text-[#17191c]'
                    : 'font-normal text-[#6b6f7a]'
                )}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={active || pending ? 1.85 : 1.5}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
