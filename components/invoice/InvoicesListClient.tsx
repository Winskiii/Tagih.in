'use client';

import * as React from 'react';
import { Download, Plus, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  Button,
  Card,
  Input,
  SegmentedTabs,
  Select,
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

function formatMonthLabel(yearMonth: string, locale: Locale): string {
  const parts = yearMonth.split('-').map(Number);
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) {
    return yearMonth;
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, 1));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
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
  const [selectedMonth, setSelectedMonth] = React.useState('');
  const [search, setSearch] = React.useState(initialSearch);

  React.useEffect(() => {
    setActiveTab(normalizeTab(initialStatus));
  }, [initialStatus]);

  React.useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  const availableMonths = React.useMemo(() => {
    const months = new Set<string>();
    for (const inv of invoices) {
      const ym = inv.issue_date.slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) {
        months.add(ym);
      }
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [invoices]);

  const monthScoped = React.useMemo(() => {
    if (!selectedMonth) return invoices;
    return invoices.filter((inv) => inv.issue_date.startsWith(selectedMonth));
  }, [invoices, selectedMonth]);

  const counts = React.useMemo(() => {
    let draft = 0;
    let sent = 0;
    let overdue = 0;
    let paid = 0;

    for (const inv of monthScoped) {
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
      all: monthScoped.length,
      draft,
      sent,
      overdue,
      paid,
    };
  }, [monthScoped]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthScoped.filter((inv) => {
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
  }, [activeTab, monthScoped, search]);

  const exportHref = React.useMemo(() => {
    const params = new URLSearchParams();
    if (selectedMonth) params.set('month', selectedMonth);
    if (activeTab !== 'all') params.set('status', activeTab);
    if (search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return qs ? `/api/invoices/export?${qs}` : '/api/invoices/export';
  }, [activeTab, search, selectedMonth]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif-display text-[32px] md:text-[44px] leading-[1.3] tracking-[-0.66px] text-[#17191c]">
            {locale === 'id' ? (
              <>
                Daftar invoice
              </>
            ) : (
              <>
                Your invoices
              </>
            )}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={exportHref}
            download
            className={buttonStyles({ variant: 'ghost', size: 'md' })}
          >
            <Download className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            {t('exportCsv')}
          </a>
          <Link
            href="/app/invoices/new"
            className={buttonStyles({ variant: 'primary', size: 'md' })}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {t('newInvoice')}
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Select
            aria-label={t('allMonths')}
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            containerClassName="w-full sm:w-44"
            className="py-2.5 text-[15px]"
          >
            <option value="">{t('allMonths')}</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym, locale)}
              </option>
            ))}
          </Select>

          <div className="w-full sm:w-64">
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
            {(activeTab !== 'all' || selectedMonth || search.trim()) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setActiveTab('all');
                  setSelectedMonth('');
                  setSearch('');
                }}
              >
                {locale === 'id' ? 'Hapus filter' : 'Clear filters'}
              </Button>
            )}
            <Link
              href="/app/invoices/new"
              className={buttonStyles({ variant: 'primary' })}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
                  <th className="pb-3 pr-4 text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('columns.number')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799]">
                    {t('columns.client')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('columns.issueDate')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('columns.dueDate')}
                  </th>
                  <th className="pb-3 px-4 text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('columns.status')}
                  </th>
                  <th className="pb-3 pl-4 text-right text-[14px] font-normal text-[#979799] whitespace-nowrap">
                    {t('columns.amount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const displayStatus = getDisplayStatus(inv);
                  const clientLabel = inv.client.company || inv.client.name;
                  return (
                    <tr
                      key={inv.id}
                      tabIndex={0}
                      role="link"
                      aria-label={`${inv.number} — ${clientLabel}`}
                      onClick={() => router.push(`/app/invoices/${inv.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          router.push(`/app/invoices/${inv.id}`);
                        }
                      }}
                      className="h-14 cursor-pointer border-b border-[#ececec] transition-colors hover:bg-[#fafafb] focus-visible:bg-[#fafafb] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#17191c] dark:focus-visible:outline-[#f4f4f6]"
                    >
                      <td className="py-3.5 pr-4 text-[15px] font-[450] text-[#17191c] tabular-nums whitespace-nowrap">
                        <Link
                          href={`/app/invoices/${inv.id}`}
                          tabIndex={-1}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:underline underline-offset-4"
                        >
                          {inv.number}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[15px] text-[#17191c]">
                          {clientLabel}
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
                      <td className="py-3.5 px-4 whitespace-nowrap">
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
