'use client';

import * as React from 'react';
import { Plus, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  Avatar,
  Button,
  Card,
  Input,
  SegmentedTabs,
  getInitials,
} from '@/components/ui';
import { ClientDialog } from '@/components/clients/ClientDialog';
import { formatMoney } from '@/lib/money';
import type { ClientWithTotals, CurrencyCode, Locale } from '@/lib/types';

export interface ClientsListClientProps {
  clients: ClientWithTotals[];
  defaultCurrency: CurrencyCode;
}

type SortKey = 'outstanding' | 'name';

export function ClientsListClient({
  clients,
  defaultCurrency,
}: ClientsListClientProps) {
  const t = useTranslations('clients');
  const locale = (useLocale() === 'id' ? 'id' : 'en') as Locale;
  const router = useRouter();

  const [search, setSearch] = React.useState('');
  const [sortBy, setSortBy] = React.useState<SortKey>('outstanding');
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = clients.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.company?.toLowerCase().includes(q) ?? false) ||
        (c.email?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'outstanding') {
        if (b.total_outstanding !== a.total_outstanding) {
          return b.total_outstanding - a.total_outstanding;
        }
        return b.total_billed - a.total_billed;
      }
      return (a.company || a.name).localeCompare(b.company || b.name, locale);
    });
  }, [clients, locale, search, sortBy]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif-display text-[32px] md:text-[44px] leading-[1.3] tracking-[-0.66px] text-[#17191c]">
            {locale === 'id' ? (
              <>
                Daftar klien
              </>
            ) : (
              <>
                Your clients
              </>
            )}
          </h1>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
          onClick={() => setDialogOpen(true)}
        >
          {t('newClient')}
        </Button>
      </div>

      {/* Search & Sort Controls */}
      {clients.length > 0 && (
        <div className="mt-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="w-full md:w-80">
            <Input
              type="search"
              aria-label={t('searchPlaceholder')}
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftAddon={
                <Search className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              }
              className="py-2.5 text-[15px]"
            />
          </div>

          <SegmentedTabs
            value={sortBy}
            onChange={setSortBy}
            items={[
              {
                value: 'outstanding',
                label:
                  locale === 'id'
                    ? 'Urutkan: Belum dibayar'
                    : 'Sort: Outstanding',
              },
              {
                value: 'name',
                label: locale === 'id' ? 'Urutkan: Nama' : 'Sort: Name',
              },
            ]}
          />
        </div>
      )}

      {/* List / Empty State */}
      {clients.length === 0 ? (
        <Card variant="neutral" padding="xl" className="mt-8 text-center">
          <p className="font-serif-display text-[26px] leading-[1.3] text-[#17191c]">
            {t('emptyTitle')}
          </p>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-[#777b86]">
            {t('emptyBody')}
          </p>
          <div className="mt-6">
            <Button
              variant="primary"
              leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
              onClick={() => setDialogOpen(true)}
            >
              {t('newClient')}
            </Button>
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <Card variant="neutral" padding="lg" className="mt-8 text-center">
          <p className="font-serif-display text-[22px] text-[#17191c]">
            {locale === 'id'
              ? `Tidak ada klien yang cocok dengan “${search}”.`
              : `No clients match “${search}”.`}
          </p>
          <div className="mt-4">
            <Button variant="ghost" size="sm" onClick={() => setSearch('')}>
              {locale === 'id' ? 'Hapus pencarian' : 'Clear search'}
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Desktop Steep Table */}
          <div className="mt-6 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ececec]">
                  <th className="pb-3 pr-4 text-[14px] font-normal text-[#979799]">
                    {t('title')}
                  </th>
                  <th className="pb-3 px-4 text-right text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {locale === 'id' ? 'Invoice' : 'Invoices'}
                  </th>
                  <th className="pb-3 px-4 text-right text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('billed')}
                  </th>
                  <th className="pb-3 px-4 text-right text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('paid')}
                  </th>
                  <th className="pb-3 pl-4 text-right text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('outstanding')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((client) => {
                  const displayName = client.company || client.name;
                  return (
                    <tr
                      key={client.id}
                      tabIndex={0}
                      role="link"
                      aria-label={displayName}
                      onClick={() => router.push(`/app/clients/${client.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          router.push(`/app/clients/${client.id}`);
                        }
                      }}
                      className="h-14 cursor-pointer border-b border-[#ececec] transition-colors hover:bg-[#fafafb] focus-visible:bg-[#fafafb] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#17191c] dark:focus-visible:outline-[#f4f4f6]"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            initials={getInitials(displayName)}
                            tint="mist"
                            size="sm"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/app/clients/${client.id}`}
                              tabIndex={-1}
                              onClick={(e) => e.stopPropagation()}
                              className="block truncate text-[15px] font-[450] text-[#17191c] hover:underline underline-offset-4"
                            >
                              {displayName}
                            </Link>
                            <p className="truncate text-[13px] text-[#777b86]">
                              {client.company && client.name !== client.company
                                ? `${client.name}${client.email ? ` · ${client.email}` : ''}`
                                : client.email ||
                                  (locale === 'id'
                                    ? 'Belum ada email'
                                    : 'No email')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                        {client.invoice_count}
                      </td>
                      <td className="py-3.5 px-4 text-right text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                        {formatMoney(
                          client.total_billed,
                          client.display_currency,
                          locale,
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                        {formatMoney(
                          client.total_paid,
                          client.display_currency,
                          locale,
                        )}
                      </td>
                      <td className="py-3.5 pl-4 text-right text-[15px] font-[480] text-[#17191c] tabular-nums whitespace-nowrap">
                        {formatMoney(
                          client.total_outstanding,
                          client.display_currency,
                          locale,
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="mt-6 space-y-3 md:hidden">
            {filtered.map((client) => (
              <Link
                key={client.id}
                href={`/app/clients/${client.id}`}
                className="block rounded-[20px] border border-[#ececec] bg-white p-4 transition-colors hover:bg-[#fafafb]"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    initials={getInitials(client.company || client.name)}
                    tint="mist"
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-[480] text-[#17191c]">
                      {client.company || client.name}
                    </p>
                    <p className="truncate text-[13px] text-[#777b86]">
                      {client.email || client.name}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#ececec] pt-3">
                  <div>
                    <p className="text-[11px] text-[#979799]">{t('billed')}</p>
                    <p className="mt-0.5 text-[13px] text-[#17191c] tabular-nums">
                      {formatMoney(
                        client.total_billed,
                        client.display_currency,
                        locale,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#979799]">{t('paid')}</p>
                    <p className="mt-0.5 text-[13px] text-[#777b86] tabular-nums">
                      {formatMoney(
                        client.total_paid,
                        client.display_currency,
                        locale,
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[#979799]">
                      {t('outstanding')}
                    </p>
                    <p className="mt-0.5 text-[13px] font-[480] text-[#17191c] tabular-nums">
                      {formatMoney(
                        client.total_outstanding,
                        client.display_currency,
                        locale,
                      )}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      <ClientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultCurrency={defaultCurrency}
        defaultLocale={locale}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
