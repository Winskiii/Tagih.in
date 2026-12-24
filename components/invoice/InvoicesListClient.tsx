'use client';

import * as React from 'react';
import { Plus, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  Button,
  Card,
  Input,
  SegmentedTabs,
  StatusBadge,
  buttonStyles,
} from '@/components/ui';
import { formatMoney } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import type { InvoiceWithRelations, Locale } from '@/lib/types';

type InvoiceFilterTab = 'all' | 'draft' | 'sent' | 'overdue' | 'paid';

export interface InvoicesListClientProps {
  invoices: InvoiceWithRelations[];
  initialStatus?: string;
  initialSearch?: string;
}

function formatDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

function normalizeTab(value?: string): InvoiceFilterTab {
  if (
    value === 'draft' ||
    value === 'sent' ||
    value === 'overdue' ||
    value === 'paid'
  ) {
    return value;
  }
  return 'all';
}

export function InvoicesListClient({
  invoices,
  initialStatus,
  initialSearch = '',
}: InvoicesListClientProps) {
  const t = useTranslations('invoices');
  const locale = (useLocale() === 'id' ? 'id' : 'en') as Locale;
  const router = useRouter();

  const [activeTab, setActiveTab] = React.useState<InvoiceFilterTab>(() =>
    normalizeTab(initialStatus),
  );
  const [search, setSearch] = React.useState(initialSearch);

  const counts = React.useMemo(() => {
    let draft = 0;
    let sent = 0;
    let overdue = 0;
    let paid = 0;

    for (const inv of invoices) {
      const display = getDisplayStatus(inv);
      if (inv.status === 'draft') draft++;
      if (
        inv.status === 'sent' ||
        inv.status === 'viewed' ||
        inv.status === 'partially_paid'
      ) {
        sent++;
      }
      if (display === 'overdue') overdue++;
      if (inv.status === 'paid') paid++;
    }

    return {
      all: invoices.length,
      draft,
      sent,
      overdue,
      paid,
    };
  }, [invoices]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const display = getDisplayStatus(inv);
      if (activeTab === 'draft' && inv.status !== 'draft') return false;
      if (
        activeTab === 'sent' &&
        inv.status !== 'sent' &&
        inv.status !== 'viewed' &&
        inv.status !== 'partially_paid'
      ) {
        return false;
      }
      if (activeTab === 'overdue' && display !== 'overdue') return false;
      if (activeTab === 'paid' && inv.status !== 'paid') return false;

      if (q) {
        const haystack = [
          inv.number,
          inv.client.name,
          inv.client.company ?? '',
          inv.client.email ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, invoices, search]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif-display text-[32px] md:text-[44px] leading-[1.3] tracking-[-0.66px] text-[#17191c]">
            {locale === 'id' ? (
              <>
                Daftar <em className="italic">invoice</em>
              </>
            ) : (
              <>
                Your <em className="italic">invoices</em>
              </>
            )}
          </h1>
        </div>

        <Link
          href="/app/invoices/new"
          className={buttonStyles({ variant: 'primary', size: 'md' })}
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          {t('newInvoice')}
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="mt-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SegmentedTabs
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { value: 'all', label: t('tabs.all'), count: counts.all },
            { value: 'draft', label: t('tabs.draft'), count: counts.draft },
            { value: 'sent', label: t('tabs.sent'), count: counts.sent },
            { value: 'overdue', label: t('tabs.overdue'), count: counts.overdue },
            { value: 'paid', label: t('tabs.paid'), count: counts.paid },
          ]}
        />

        <div className="w-full md:w-72">
          <Input
            type="search"
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<Search className="h-4 w-4" strokeWidth={1.5} />}
            className="py-2.5 text-[15px]"
          />
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <Card variant="neutral" padding="xl" className="mt-8 text-center">
          <p className="font-serif-display text-[26px] leading-[1.3] text-[#17191c]">
            {t('emptyTitle')}
          </p>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-[#777b86]">
            {t('emptyBody')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {(activeTab !== 'all' || search.trim()) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setActiveTab('all');
                  setSearch('');
                }}
              >
                {t('tabs.all')}
              </Button>
            )}
            <Link
              href="/app/invoices/new"
              className={buttonStyles({ variant: 'primary' })}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              {t('newInvoice')}
            </Link>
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
                    {t('columns.number')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799]">
                    {t('columns.client')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799]">
                    {t('columns.issueDate')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799]">
                    {t('columns.dueDate')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799]">
                    {t('columns.status')}
                  </th>
                  <th className="pb-3 pl-4 text-right text-[14px] font-normal text-[#979799]">
                    {t('columns.amount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const displayStatus = getDisplayStatus(inv);
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => router.push(`/app/invoices/${inv.id}`)}
                      className="h-14 cursor-pointer border-b border-[#ececec] transition-colors hover:bg-[#fafafb]"
                    >
                      <td className="py-3.5 pr-4 text-[15px] font-[450] text-[#17191c] tabular-nums whitespace-nowrap">
                        <Link
                          href={`/app/invoices/${inv.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:underline underline-offset-4"
                        >
                          {inv.number}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[15px] text-[#17191c]">
                          {inv.client.company || inv.client.name}
                        </p>
                        {inv.client.company &&
                          inv.client.name !== inv.client.company && (
                            <p className="text-[13px] text-[#777b86]">
                              {inv.client.name}
                            </p>
                          )}
                      </td>
                      <td className="py-3.5 px-4 text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                        {formatDate(inv.issue_date, locale)}
                      </td>
                      <td className="py-3.5 px-4 text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                        {formatDate(inv.due_date, locale)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          status={displayStatus}
                          label={t(`status.${displayStatus}`)}
                        />
                      </td>
                      <td className="py-3.5 pl-4 text-right text-[15px] font-[480] text-[#17191c] tabular-nums whitespace-nowrap">
                        {formatMoney(inv.total, inv.currency, locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="mt-6 space-y-3 md:hidden">
            {filtered.map((inv) => {
              const displayStatus = getDisplayStatus(inv);
              return (
                <Link
                  key={inv.id}
                  href={`/app/invoices/${inv.id}`}
                  className="block rounded-[20px] border border-[#ececec] bg-white p-4 transition-colors hover:bg-[#fafafb]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-[480] text-[#17191c] truncate">
                        {inv.client.company || inv.client.name}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#979799] tabular-nums">
                        {inv.number}
                      </p>
                    </div>
                    <StatusBadge
                      status={displayStatus}
                      label={t(`status.${displayStatus}`)}
                    />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#ececec] pt-3">
                    <span className="text-[13px] text-[#777b86] tabular-nums">
                      {t('columns.dueDate')} {formatDate(inv.due_date, locale)}
                    </span>
                    <span className="text-[16px] font-[480] text-[#17191c] tabular-nums">
                      {formatMoney(inv.total, inv.currency, locale)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
