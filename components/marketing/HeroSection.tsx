import * as React from 'react';
import NextLink from 'next/link';
import { ArrowUp, AtSign, Info } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { TextShimmer } from '@/components/core/text-shimmer';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { buttonStyles } from '@/components/ui/Button';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import type { DisplayInvoiceStatus } from '@/lib/types';

const HERO_INVOICES: Array<{
  client: string;
  number: string;
  amount: string;
  status: DisplayInvoiceStatus;
}> = [
  {
    client: 'PT Acme Indonesia',
    number: 'INV-2026-0042',
    amount: 'Rp 14.715.000',
    status: 'sent',
  },
  {
    client: 'Kopi Senja Group',
    number: 'INV-2026-0041',
    amount: 'Rp 8.500.000',
    status: 'paid',
  },
  {
    client: 'Studio Nala',
    number: 'INV-2026-0039',
    amount: 'Rp 12.200.000',
    status: 'overdue',
  },
  {
    client: 'Nusantara Tech',
    number: 'INV-2026-0038',
    amount: 'Rp 18.500.000',
    status: 'partially_paid',
  },
  {
    client: 'Karsa Creative',
    number: 'INV-2026-0037',
    amount: 'Rp 6.000.000',
    status: 'draft',
  },
];

export function HeroSection() {
  const t = useTranslations('landing');
  const tStatus = useTranslations('invoices.status');

  const heroHeadline = `${t('heroTitleStart')} ${t('heroTitleItalic')}${
    t('heroTitleEnd').startsWith('.') ? '' : ' '
  }${t('heroTitleEnd')}`;

  return (
    <section className="relative overflow-hidden bg-white pb-14 pt-8 sm:pt-12 md:pt-16 lg:pb-24 lg:pt-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
        {/* Centered Editorial Display Headline */}
        <ScrollReveal variant="blur-rise" duration={750} className="relative z-10 mx-auto max-w-[820px] text-center">
          <h1 className="font-serif-display text-[40px] font-normal leading-[1.12] tracking-[-0.025em] text-[#17191c] sm:text-[54px] md:text-[64px] lg:text-[90px] lg:leading-[1.12] lg:tracking-[-2.25px]">
            <TextShimmer
              as="span"
              duration={2.4}
              spread={2.4}
              className="pb-1"
            >
              {heroHeadline}
            </TextShimmer>
          </h1>

          <p className="mx-auto mt-6 max-w-[560px] text-[17px] leading-[1.45] text-[#777b86] md:text-[18px]">
            {t('heroSubtitle')}
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <Link
              href="/create"
              className={buttonStyles({ variant: 'primary', size: 'lg', className: 'w-full sm:w-auto' })}
            >
              {t('ctaPrimary')}
            </Link>
            <NextLink
              href="/i/demo-inv-2026-0042"
              className={buttonStyles({ variant: 'ghost', size: 'lg', className: 'w-full sm:w-auto' })}
            >
              {t('ctaSecondary')}
            </NextLink>
          </div>
        </ScrollReveal>

        {/* 4 Floating Product Artifacts Mosaic */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-12 lg:mt-16 lg:gap-7">
          {/* Artifact 1: Compact 5-row Invoice Table */}
          <ScrollReveal variant="rise" delay={80} className="md:col-span-7 lg:col-span-7">
          <Card
            variant="artifact"
            padding="none"
            className="animate-steep-float h-full overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#ececec] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-[450] text-[#17191c]">
                  Recent invoices
                </span>
                <span className="inline-flex items-center rounded-full bg-[#f2f2f3] px-2.5 py-0.5 text-[11px] font-[450] text-[#6b6f7a]">
                  {t('samplePreview')}
                </span>
              </div>
              <span className="text-[13px] text-[#979799]">Winston Studio</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ececec] text-[12px] font-normal text-[#979799]">
                    <th className="px-4 py-2.5 font-normal sm:px-5">Client</th>
                    <th className="hidden px-3 py-2.5 font-normal sm:table-cell">
                      Number
                    </th>
                    <th className="px-2 py-2.5 text-right font-normal sm:px-3">
                      Amount
                    </th>
                    <th className="px-4 py-2.5 text-right font-normal sm:px-5">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ececec] text-[13px] sm:text-[14px]">
                  {HERO_INVOICES.map((inv) => (
                    <tr
                      key={inv.number}
                      className="transition-colors hover:bg-[#fafafb]"
                    >
                      <td className="max-w-[130px] truncate px-4 py-3 font-[450] text-[#17191c] sm:max-w-none sm:px-5 sm:whitespace-nowrap">
                        {inv.client}
                      </td>
                      <td className="hidden px-3 py-3 text-[#6b6f7a] tabular-nums sm:table-cell whitespace-nowrap">
                        {inv.number}
                      </td>
                      <td className="px-2 py-3 text-right font-[450] text-[#17191c] tabular-nums whitespace-nowrap sm:px-3">
                        {inv.amount}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap sm:px-5">
                        <StatusBadge
                          status={inv.status}
                          label={tStatus(inv.status)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          </ScrollReveal>

          {/* Artifact 2: "Paid this month" Stat Card + Sienna sparkline + WJ Avatar cursor */}
          <ScrollReveal variant="rise" delay={180} className="md:col-span-5 lg:col-span-5 lg:-mt-4">
          <Card
            variant="artifact"
            padding="md"
            className="animate-steep-float flex h-full flex-col justify-between"
            style={{ animationDelay: '1.2s' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] text-[#979799]">Paid this month</p>
                  <span className="inline-flex items-center rounded-full bg-[#f2f2f3] px-2.5 py-0.5 text-[11px] font-[450] text-[#6b6f7a]">
                    {t('samplePreview')}
                  </span>
                </div>
                <p className="mt-1.5 text-[28px] font-[500] leading-[1.15] tracking-[-0.02em] text-[#17191c] tabular-nums">
                  Rp 48,2 jt
                </p>
                <p className="mt-1.5 text-[14px] text-[#6b6f7a]">
                  ↑ 18% vs last month
                </p>
              </div>
              <Avatar initials="WJ" tint="mist" size="md" cursorMotif />
            </div>

            <div className="mt-6">
              <svg
                viewBox="0 0 280 76"
                className="h-[76px] w-full overflow-visible"
                role="img"
                aria-label="Illustrative sample sparkline for monthly paid invoices"
              >
                <defs>
                  <linearGradient
                    id="steep-spark-fill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#fbe1d1" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#fbe1d1" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 4 62 C 38 58, 54 44, 88 46 C 122 48, 146 28, 180 30 C 214 32, 240 16, 276 8 L 276 74 L 4 74 Z"
                  fill="url(#steep-spark-fill)"
                />
                <path
                  d="M 4 62 C 38 58, 54 44, 88 46 C 122 48, 146 28, 180 30 C 214 32, 240 16, 276 8"
                  fill="none"
                  stroke="#5d2a1a"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <circle cx="276" cy="8" r="3.5" fill="#5d2a1a" />
              </svg>
              <div className="mt-2 flex items-center justify-between text-[12px] text-[#979799]">
                <span>1 Dec</span>
                <span>12 settled invoices</span>
                <span>24 Dec</span>
              </div>
            </div>
          </Card>
          </ScrollReveal>

          {/* Artifact 3: Revenue Line Chart (Aug–Dec Sienna SVG line, no gridlines) */}
          <ScrollReveal variant="rise" delay={120} className="md:col-span-5 lg:col-span-5">
          <Card
            variant="artifact"
            padding="md"
            className="animate-steep-float h-full"
            style={{ animationDelay: '2.4s' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] text-[#979799]">Revenue received</p>
                  <span className="inline-flex items-center rounded-full bg-[#f2f2f3] px-2.5 py-0.5 text-[11px] font-[450] text-[#6b6f7a]">
                    {t('samplePreview')}
                  </span>
                </div>
                <p className="mt-1 text-[20px] font-[500] tracking-[-0.01em] text-[#17191c] tabular-nums">
                  Rp 214,6 jt
                </p>
              </div>
              <span className="text-[13px] text-[#6b6f7a]">Aug – Dec</span>
            </div>

            <div className="mt-5">
              <svg
                viewBox="0 0 320 96"
                className="h-[96px] w-full overflow-visible"
                role="img"
                aria-label="Illustrative sample revenue chart from August to December"
              >
                <path
                  d="M 8 76 C 46 68, 66 56, 86 58 C 118 61, 138 36, 162 40 C 194 45, 218 22, 240 24 C 270 26, 290 14, 312 10"
                  fill="none"
                  stroke="#5d2a1a"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {[
                  { x: 8, y: 76 },
                  { x: 86, y: 58 },
                  { x: 162, y: 40 },
                  { x: 240, y: 24 },
                  { x: 312, y: 10 },
                ].map((pt, i) => (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r="3"
                    fill="#ffffff"
                    stroke="#5d2a1a"
                    strokeWidth="1.75"
                  />
                ))}
              </svg>
              <div className="mt-2 flex items-center justify-between text-[13px] text-[#979799]">
                <span>Aug</span>
                <span>Sep</span>
                <span>Oct</span>
                <span>Nov</span>
                <span>Dec</span>
              </div>
            </div>
          </Card>
          </ScrollReveal>

          {/* Artifact 4: Quick-create Composer Card */}
          <ScrollReveal variant="rise" delay={220} className="md:col-span-7 lg:col-span-7 lg:mt-4">
          <Card
            variant="artifact"
            padding="md"
            className="animate-steep-float flex h-full flex-col justify-between"
            style={{ animationDelay: '3.6s' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[14px] text-[#979799]">Quick draft</span>
                <span className="inline-flex items-center rounded-full bg-[#f2f2f3] px-2.5 py-0.5 text-[11px] font-[450] text-[#6b6f7a]">
                  {t('samplePreview')}
                </span>
              </div>
              <span className="text-[13px] text-[#6b6f7a]">
                PPN 11% · PPh 23 ready
              </span>
            </div>

            <div className="mt-4 rounded-[16px] border border-[#ececec] bg-white p-4">
              <p className="text-[16px] leading-[1.45] text-[#17191c]">
                Bill <span className="font-[480]">PT Acme</span>{' '}
                <span className="tabular-nums font-[480]">Rp 14.715.000</span>{' '}
                for brand identity…
              </p>

              <div className="mt-5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/create"
                    aria-label="Open invoice creator with client details"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c]"
                  >
                    <AtSign className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/create"
                    aria-label="Configure invoice tax details"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c]"
                  >
                    <Info className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                  <span className="ml-1 hidden text-[13px] text-[#979799] sm:inline">
                    Due in 14 days · IDR
                  </span>
                </div>

                <Link
                  href="/create"
                  aria-label="Create invoice now"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#17191c] text-white transition-colors hover:bg-[#2a2d31]"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Card>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
