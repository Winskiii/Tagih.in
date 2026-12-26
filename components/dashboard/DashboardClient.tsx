'use client';

import * as React from 'react';
import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { GuestClaimBanner } from '@/components/dashboard/GuestClaimBanner';
import { Tilt } from '@/components/core/tilt';
import MetricCard from '@/components/kokonutui/metric-card';
import type { DailyRevenueMetrics } from '@/lib/data/repository';
import {
  Avatar,
  Badge,
  buttonStyles,
  Card,
  CategoryTag,
  getInitials,
  StatusBadge,
} from '@/components/ui';
import { formatCompactMoney, formatMoney } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import type {
  ClientWithTotals,
  DashboardSummary,
  DisplayInvoiceStatus,
  InvoiceWithRelations,
  Locale,
} from '@/lib/types';

export interface DashboardClientProps {
  firstName: string;
  greetingKey: 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening';
  todayLabel: string;
  totalInvoices: number;
  summary: DashboardSummary;
  dailyMetrics: DailyRevenueMetrics;
  recentInvoices: InvoiceWithRelations[];
  topClients: ClientWithTotals[];
}

function formatShortDate(isoDate: string, locale: Locale): string {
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

export function DashboardClient({
  firstName,
  greetingKey,
  todayLabel,
  totalInvoices,
  summary,
  dailyMetrics,
  recentInvoices,
  topClients,
}: DashboardClientProps) {
  const t = useTranslations('dashboard');
  const tInv = useTranslations('invoices');
  const locale = useLocale() as Locale;
  const router = useRouter();

  const statusLabel = (status: DisplayInvoiceStatus) =>
    tInv(`status.${status}`);

  const monthDeltaPct = React.useMemo(() => {
    if (summary.paid_last_month <= 0) return null;
    const raw =
      ((summary.paid_this_month - summary.paid_last_month) /
        summary.paid_last_month) *
      100;
    return Math.round(raw);
  }, [summary.paid_this_month, summary.paid_last_month]);

  const metricSegments = React.useMemo(
    () =>
      locale === 'id'
        ? ['Pembayaran online', 'Transfer bank', 'Tunai & lainnya']
        : ['Online payments', 'Bank transfer', 'Cash & other'],
    [locale]
  );

  const metricLabels = React.useMemo(
    () =>
      locale === 'id'
        ? {
            previousPeriod: 'Periode sebelumnya',
            vsPreviousDays: (days: number) => `vs ${days} hari sebelumnya`,
            clear: 'Hapus',
            newPeriod: 'Baru',
            dayUnit: 'H',
          }
        : {
            previousPeriod: 'Previous period',
            vsPreviousDays: (days: number) => `vs previous ${days} days`,
            clear: 'Clear',
            newPeriod: 'New',
            dayUnit: 'D',
          },
    [locale]
  );

  return (
    <div className="space-y-10">
      <div>
        {/* Pending Guest Invoice Claim Banner */}
        <GuestClaimBanner />

        {/* Editorial Greeting Header */}
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif-display text-[32px] font-normal leading-[1.2] tracking-[-0.66px] text-[#17191c] sm:text-[44px]">
              {t(greetingKey)} {firstName}.
            </h1>
            <p className="mt-1.5 text-[15px] text-[#777b86]">{todayLabel}</p>
          </div>
        </header>
      </div>

      {/* Empty State — Single Blush Peach Accent Card */}
      {totalInvoices === 0 ? (
        <Card variant="peach" padding="xl" className="max-w-[720px]">
          <h2 className="font-serif-display text-[32px] font-normal leading-[1.2] tracking-[-0.66px] text-[#5d2a1a] sm:text-[40px]">
            {t('emptyTitle')}
          </h2>
          <p className="mt-3 max-w-[540px] text-[17px] leading-[1.45] text-[#5d2a1a]/85">
            {t('emptyBody')}
          </p>
          <div className="mt-7">
            <Link
              href="/app/invoices/new"
              className={buttonStyles({ variant: 'primary', size: 'md' })}
            >
              {t('emptyCta')}
            </Link>
          </div>
        </Card>
      ) : (
        <>
          {/* KPI Row — 4 Floating Artifacts */}
          <section aria-label="Key metrics">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Outstanding */}
              <Link
                href="/app/invoices?status=sent"
                className="group block rounded-[20px]"
              >
                <Card
                  variant="artifact"
                  padding="md"
                  className="h-full transition-transform duration-150 group-hover:-translate-y-0.5"
                >
                  <p className="text-[14px] text-[#979799]">
                    {t('outstanding')}
                  </p>
                  <p
                    title={formatMoney(
                      summary.outstanding,
                      summary.currency,
                      locale
                    )}
                    className="tabular-nums mt-3 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c]"
                  >
                    {formatCompactMoney(
                      summary.outstanding,
                      summary.currency,
                      locale
                    )}
                  </p>
                  <p className="mt-2.5 text-[14px] text-[#777b86]">
                    {t('openInvoices', { count: summary.open_count })}
                  </p>
                </Card>
              </Link>

              {/* 2. Overdue (Single Blush Peach accent on screen if overdue > 0) */}
              <Link
                href="/app/invoices?status=overdue"
                className="group block rounded-[20px]"
              >
                <Card
                  variant="artifact"
                  padding="md"
                  className="h-full transition-transform duration-150 group-hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14px] text-[#979799]">{t('overdue')}</p>
                    {summary.overdue_count > 0 && (
                      <Badge variant="peach" className="tabular-nums">
                        {t('overdueInvoices', { count: summary.overdue_count })}
                      </Badge>
                    )}
                  </div>
                  <p
                    title={formatMoney(
                      summary.overdue,
                      summary.currency,
                      locale
                    )}
                    className="tabular-nums mt-3 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c]"
                  >
                    {formatCompactMoney(
                      summary.overdue,
                      summary.currency,
                      locale
                    )}
                  </p>
                  <p className="mt-2.5 text-[14px] text-[#777b86]">
                    {summary.overdue_count === 0
                      ? locale === 'id'
                        ? 'Semua tepat waktu'
                        : 'All on schedule'
                      : locale === 'id'
                        ? 'Perlu pengingat ramah'
                        : 'Needs a polite reminder'}
                  </p>
                </Card>
              </Link>

              {/* 3. Paid This Month */}
              <Link
                href="/app/invoices?status=paid"
                className="group block rounded-[20px]"
              >
                <Card
                  variant="artifact"
                  padding="md"
                  className="h-full transition-transform duration-150 group-hover:-translate-y-0.5"
                >
                  <p className="text-[14px] text-[#979799]">
                    {t('paidThisMonth')}
                  </p>
                  <p
                    title={formatMoney(
                      summary.paid_this_month,
                      summary.currency,
                      locale
                    )}
                    className="tabular-nums mt-3 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c]"
                  >
                    {formatCompactMoney(
                      summary.paid_this_month,
                      summary.currency,
                      locale
                    )}
                  </p>
                  <p className="tabular-nums mt-2.5 text-[14px] text-[#777b86]">
                    {monthDeltaPct !== null ? (
                      <>
                        <span aria-hidden="true">
                          {monthDeltaPct >= 0 ? '↑' : '↓'}
                        </span>{' '}
                        {Math.abs(monthDeltaPct)}%{' '}
                        {locale === 'id' ? 'dari bulan lalu' : 'vs last month'}
                      </>
                    ) : locale === 'id' ? (
                      'Bulan berjalan'
                    ) : (
                      'Current month'
                    )}
                  </p>
                </Card>
              </Link>

              {/* 4. Avg. Days to Pay */}
              <Card variant="artifact" padding="md" className="h-full">
                <p className="text-[14px] text-[#979799]">{t('avgDaysToPay')}</p>
                <p className="tabular-nums mt-3 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c]">
                  {summary.avg_days_to_pay !== null
                    ? t('days', { count: summary.avg_days_to_pay })
                    : t('noData')}
                </p>
                <p className="mt-2.5 text-[14px] text-[#777b86]">
                  {t('last90Days')}
                </p>
              </Card>
            </div>

            {/* Subtle Multi-Currency Breakdown */}
            {summary.other_currencies.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] text-[#6b6f7a]">
                <span className="text-[#979799]">
                  {locale === 'id'
                    ? 'Mata uang lain (tanpa konversi):'
                    : 'Other currencies (no FX conversion):'}
                </span>
                {summary.other_currencies.map((item) => (
                  <span key={item.currency} className="tabular-nums">
                    <span className="font-[450] text-[#17191c]">
                      {item.currency}
                    </span>{' '}
                    {item.outstanding > 0 && (
                      <span>
                        {formatMoney(item.outstanding, item.currency, locale)}{' '}
                        {locale === 'id' ? 'berjalan' : 'open'}
                      </span>
                    )}
                    {item.outstanding > 0 && item.overdue > 0 && ' · '}
                    {item.overdue > 0 && (
                      <span>
                        {formatMoney(item.overdue, item.currency, locale)}{' '}
                        {locale === 'id' ? 'terlambat' : 'overdue'}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 12-Col Split: Revenue MetricCard (8) + Top Clients (4) */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Revenue Received — Kokonut UI MetricCard */}
            <div className="lg:col-span-8">
              <Tilt rotationFactor={3}>
                <MetricCard
                  label={`${t('revenueTrend')} · ${dailyMetrics.currency}`}
                  segments={metricSegments}
                  data={dailyMetrics.data}
                  events={dailyMetrics.events}
                  periods={[7, 30, 90]}
                  defaultPeriod={30}
                  format="currency"
                  currency={dailyMetrics.currency}
                  locale={locale === 'id' ? 'id-ID' : 'en-US'}
                  labels={metricLabels}
                  className="max-w-none"
                />
              </Tilt>
            </div>

            {/* Top Clients in Neutral Mist Card */}
            <Card
              variant="neutral"
              padding="lg"
              className="lg:col-span-4 flex flex-col"
            >
              <div className="mb-5 flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-[20px] font-[450] tracking-[-0.2px] text-[#17191c]">
                    {t('topClients')}
                  </h2>
                  <CategoryTag className="mt-0.5">
                    {t('byOutstanding')}
                  </CategoryTag>
                </div>
                <Link
                  href="/app/clients"
                  className="text-[14px] text-[#6b6f7a] underline-offset-4 hover:text-[#17191c] hover:underline"
                >
                  {locale === 'id' ? 'Semua →' : 'All →'}
                </Link>
              </div>

              {topClients.length === 0 ? (
                <p className="my-auto text-[15px] text-[#6b6f7a]">
                  {locale === 'id'
                    ? 'Belum ada klien aktif.'
                    : 'No active clients yet.'}
                </p>
              ) : (
                <ul className="divide-y divide-[#ececec]">
                  {topClients.map((client) => {
                    const displayName = client.company || client.name;
                    return (
                      <li key={client.id}>
                        <Link
                          href={`/app/clients/${client.id}`}
                          className="flex items-center justify-between gap-3 rounded-[12px] py-3 first:pt-0 last:pb-0 transition-opacity hover:opacity-75"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar
                              initials={getInitials(displayName)}
                              tint="ink"
                              size="sm"
                              className="[&>span]:bg-white [&>span]:text-[#17191c]"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-[450] text-[#17191c]">
                                {displayName}
                              </p>
                              <p className="truncate text-[13px] text-[#6b6f7a]">
                                {client.invoice_count}{' '}
                                {client.invoice_count === 1
                                  ? 'invoice'
                                  : 'invoices'}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="tabular-nums text-[15px] font-[450] text-[#17191c]">
                              {formatCompactMoney(
                                client.total_outstanding > 0
                                  ? client.total_outstanding
                                  : client.total_billed,
                                client.display_currency,
                                locale
                              )}
                            </p>
                            <p className="text-[12px] text-[#979799]">
                              {client.total_outstanding > 0
                                ? locale === 'id'
                                  ? 'terutang'
                                  : 'open'
                                : locale === 'id'
                                  ? 'ditagih'
                                  : 'billed'}
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </section>

          {/* Recent Invoices (Top 5) */}
          <section aria-label={t('recentInvoices')} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-[22px] font-[430] tracking-[-0.2px] text-[#17191c]">
                {t('recentInvoices')}
              </h2>
              <Link
                href="/app/invoices"
                className="inline-flex items-center gap-1 text-[15px] text-[#17191c] underline-offset-4 hover:underline"
              >
                {t('viewAll')}
              </Link>
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ececec] text-[14px] font-normal text-[#979799]">
                    <th className="py-3 pr-4 font-normal">
                      {tInv('columns.number')}
                    </th>
                    <th className="py-3 px-4 font-normal">
                      {tInv('columns.client')}
                    </th>
                    <th className="py-3 px-4 font-normal">
                      {tInv('columns.dueDate')}
                    </th>
                    <th className="py-3 px-4 font-normal">
                      {tInv('columns.status')}
                    </th>
                    <th className="py-3 pl-4 text-right font-normal">
                      {tInv('columns.amount')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ececec]">
                  {recentInvoices.map((inv) => {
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
                        className="h-14 cursor-pointer transition-colors hover:bg-[#fafafb] focus-visible:bg-[#fafafb] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#17191c] dark:focus-visible:outline-[#f4f4f6]"
                      >
                        <td className="tabular-nums py-3 pr-4 text-[15px] font-[450] text-[#17191c]">
                          {inv.number}
                        </td>
                        <td className="py-3 px-4 text-[15px] text-[#17191c]">
                          {clientLabel}
                        </td>
                        <td className="tabular-nums py-3 px-4 text-[15px] text-[#777b86]">
                          {formatShortDate(inv.due_date, locale)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge
                            status={displayStatus}
                            label={statusLabel(displayStatus)}
                          />
                        </td>
                        <td className="tabular-nums py-3 pl-4 text-right text-[15px] font-[450] text-[#17191c]">
                          {formatMoney(inv.total, inv.currency, locale)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 sm:hidden">
              {recentInvoices.map((inv) => {
                const displayStatus = getDisplayStatus(inv);
                const clientLabel = inv.client.company || inv.client.name;
                return (
                  <Link
                    key={inv.id}
                    href={`/app/invoices/${inv.id}`}
                    className="block rounded-[20px]"
                  >
                    <Card variant="neutral" padding="sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-[450] text-[#17191c]">
                            {clientLabel}
                          </p>
                          <p className="tabular-nums mt-0.5 text-[13px] text-[#6b6f7a]">
                            {inv.number} · {formatShortDate(inv.due_date, locale)}
                          </p>
                        </div>
                        <StatusBadge
                          status={displayStatus}
                          label={statusLabel(displayStatus)}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <p className="tabular-nums text-[16px] font-[480] text-[#17191c]">
                          {formatMoney(inv.total, inv.currency, locale)}
                        </p>
                        <ArrowRight
                          className="h-4 w-4 text-[#777b86]"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
