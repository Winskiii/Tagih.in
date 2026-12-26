import * as React from 'react';
import { getLocale } from 'next-intl/server';
import { DashboardClient } from '@/components/dashboard/DashboardClient';
import {
  getActiveContext,
  getDailyRevenueMetrics,
  getDashboardSummary,
  listClients,
  listInvoices,
} from '@/lib/data/repository';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

function getJakartaGreetingKey(
  now: Date = new Date()
): 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening' {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    hour: 'numeric',
    hour12: false,
  }).format(now);
  const hour = Number(hourStr);
  if (hour < 12) return 'greetingMorning';
  if (hour < 18) return 'greetingAfternoon';
  return 'greetingEvening';
}

function formatTodayJakarta(locale: Locale, now: Date = new Date()): string {
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
}

export default async function DashboardPage() {
  const locale = (await getLocale()) as Locale;

  const [ctx, summary, dailyMetrics, recentInvoices, clients] = await Promise.all([
    getActiveContext(),
    getDashboardSummary(),
    getDailyRevenueMetrics(undefined, 180),
    listInvoices({ limit: 5 }),
    listClients(),
  ]);

  const rawName =
    ctx.profile.full_name?.trim() ||
    (ctx.business.name && ctx.business.name !== 'My Business'
      ? ctx.business.name
      : '') ||
    ctx.profile.email?.split('@')[0]?.trim() ||
    'there';
  const firstName = rawName.split(/\s+/)[0] || rawName;

  const topClients = [...clients]
    .sort(
      (a, b) =>
        b.total_outstanding - a.total_outstanding ||
        b.total_billed - a.total_billed
    )
    .slice(0, 5);

  return (
    <DashboardClient
      firstName={firstName}
      greetingKey={getJakartaGreetingKey()}
      todayLabel={formatTodayJakarta(locale)}
      totalInvoices={recentInvoices.length}
      summary={summary}
      dailyMetrics={dailyMetrics}
      recentInvoices={recentInvoices}
      topClients={topClients}
    />
  );
}
