import * as React from 'react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Card, CategoryTag } from '@/components/ui/Card';
import { buttonStyles } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const PAYMENT_RAILS = [
  'QRIS',
  'BCA VA',
  'Mandiri VA',
  'BNI VA',
  'OVO',
  'DANA',
  'Visa',
  'Mastercard',
];

export function LandingSections() {
  const t = useTranslations('landing');

  const features = [
    {
      tag: t('feature1Tag'),
      title: t('feature1Title'),
      body: t('feature1Body'),
      link: t('feature1Link'),
      href: '/create',
      external: false,
    },
    {
      tag: t('feature2Tag'),
      title: t('feature2Title'),
      body: t('feature2Body'),
      link: t('feature2Link'),
      href: '/i/demo-inv-2026-0042',
      external: true,
    },
    {
      tag: t('feature3Tag'),
      title: t('feature3Title'),
      body: t('feature3Body'),
      link: t('feature3Link'),
      href: '/app/dashboard',
      external: false,
    },
  ];

  return (
    <>
      {/* Section 1: 3-Column Neutral Feature Cards (Fog White) */}
      <section id="features" className="bg-[#fafafb] py-14 md:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
          <ScrollReveal variant="blur-rise" className="max-w-[680px]">
            <h2 className="font-serif-display text-[40px] font-normal leading-[1.2] tracking-[-0.015em] text-[#17191c] md:text-[56px] lg:text-[64px] lg:tracking-[-0.96px]">
              {t('featuresTitle')}
            </h2>
            <p className="mt-4 text-[17px] leading-[1.45] text-[#777b86] md:text-[18px]">
              {t('featuresSubtitle')}
            </p>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {features.map((feat, idx) => (
              <ScrollReveal
                key={feat.title}
                variant="rise"
                delay={idx * 100}
                className="h-full"
              >
              <Card
                variant="neutral"
                padding="lg"
                className="flex h-full flex-col justify-between"
              >
                <div>
                  <CategoryTag>{feat.tag}</CategoryTag>
                  <h3 className="mt-3 text-[20px] font-[500] leading-[1.3] text-[#17191c]">
                    {feat.title}
                  </h3>
                  <p className="mt-3 text-[16px] leading-[1.5] text-[#17191c]/85">
                    {feat.body}
                  </p>
                </div>

                <div className="mt-6 pt-2">
                  {feat.external ? (
                    <NextLink
                      href={feat.href}
                      className="inline-block py-2 text-[16px] font-normal text-[#17191c] underline-offset-4 hover:underline"
                    >
                      {feat.link}
                    </NextLink>
                  ) : (
                    <Link
                      href={feat.href}
                      className="inline-block py-2 text-[16px] font-normal text-[#17191c] underline-offset-4 hover:underline"
                    >
                      {feat.link}
                    </Link>
                  )}
                </div>
              </Card>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Local Payments 2-Column Showcase (Paper White) */}
      <section id="payments" className="bg-white py-14 md:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <ScrollReveal variant="slide-left" className="lg:col-span-6">
              <CategoryTag>Pembayaran lokal Indonesia</CategoryTag>
              <h2 className="font-serif-display mt-3 text-[36px] font-normal leading-[1.2] tracking-[-0.015em] text-[#17191c] md:text-[44px] lg:tracking-[-0.66px]">
                {t('paymentsTitle')}
              </h2>
              <p className="mt-4 text-[17px] leading-[1.5] text-[#777b86]">
                {t('paymentsSubtitle')}
              </p>

              <div className="mt-7 flex flex-wrap gap-2">
                {PAYMENT_RAILS.map((rail) => (
                  <span
                    key={rail}
                    className="inline-flex h-8 items-center rounded-full bg-[#f2f2f3] px-3.5 text-[13px] font-[450] text-[#17191c]"
                  >
                    {rail}
                  </span>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link
                  href="/payments"
                  className="inline-block py-2 text-[16px] font-normal text-[#17191c] underline-offset-4 hover:underline"
                >
                  Explore local payments →
                </Link>
                <NextLink
                  href="/i/demo-inv-2026-0042"
                  className="inline-block py-2 text-[16px] font-normal text-[#777b86] underline-offset-4 hover:text-[#17191c] hover:underline"
                >
                  {t('feature2Link')}
                </NextLink>
              </div>
            </ScrollReveal>

            {/* Floating Invoice Document Preview Snippet */}
            <ScrollReveal variant="slide-right" delay={120} className="lg:col-span-6">
              <Card variant="artifact" padding="lg">
                <div className="mb-4 flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full bg-[#f2f2f3] px-2.5 py-0.5 text-[11px] font-[450] text-[#6b6f7a]">
                    {t('samplePreview')}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4 border-b border-[#ececec] pb-5">
                  <div>
                    <p className="text-[16px] font-[500] text-[#17191c]">
                      Winston Studio
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#6b6f7a]">
                      NPWP 01.234.567.8-901.000
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-serif-display text-[28px] leading-none text-[#17191c]">
                      Invoice
                    </p>
                    <p className="mt-1 text-[13px] text-[#979799] tabular-nums">
                      INV-2026-0042
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 text-[14px]">
                  <div>
                    <p className="text-[#979799]">Billed to</p>
                    <p className="mt-0.5 font-[450] text-[#17191c]">
                      PT Acme Indonesia
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#979799]">Status</p>
                    <div className="mt-1">
                      <StatusBadge status="sent" />
                    </div>
                  </div>
                </div>

                <div className="mt-5 divide-y divide-[#ececec] border-y border-[#ececec] text-[14px]">
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[#17191c]">
                      Brand Identity System
                    </span>
                    <span className="font-[450] tabular-nums text-[#17191c]">
                      Rp 10.000.000
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[#17191c]">
                      Editorial Guidelines &amp; Kit
                    </span>
                    <span className="font-[450] tabular-nums text-[#17191c]">
                      Rp 5.000.000
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-[14px]">
                  <div className="flex justify-between text-[#6b6f7a]">
                    <span>Discount (10%)</span>
                    <span className="tabular-nums">−Rp 1.500.000</span>
                  </div>
                  <div className="flex justify-between text-[#6b6f7a]">
                    <span>PPN 11% · PPh 23 (−2%)</span>
                    <span className="tabular-nums">+Rp 1.215.000</span>
                  </div>
                  <div className="flex items-baseline justify-between pt-2 text-[#17191c]">
                    <span className="font-[450]">Amount due</span>
                    <span className="text-[22px] font-[500] tabular-nums">
                      Rp 14.715.000
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <NextLink
                    href="/i/demo-inv-2026-0042"
                    className={buttonStyles({
                      variant: 'primary',
                      size: 'md',
                      className: 'flex-1',
                    })}
                  >
                    Pay now
                  </NextLink>
                  <NextLink
                    href="/i/demo-inv-2026-0042"
                    className={buttonStyles({
                      variant: 'ghost',
                      size: 'md',
                      className: 'flex-1',
                    })}
                  >
                    Download PDF
                  </NextLink>
                </div>
              </Card>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Section 3: ONE Accent Blush Peach Instant Builder Callout (on Paper White) */}
      <section id="instant-builder" className="bg-white pb-14 pt-4 md:pb-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
          <ScrollReveal variant="scale" duration={750}>
            <Card variant="peach" padding="xl" className="p-6 sm:p-8 md:p-10">
              <p className="text-[14px] font-normal text-[#5d2a1a]/75">
                {t('instantLabel')}
              </p>
              <h2 className="font-serif-display mt-3 max-w-[820px] text-[30px] font-normal leading-[1.2] tracking-[-0.015em] text-[#5d2a1a] sm:text-[36px] md:text-[42px]">
                {t('instantTitle')}
              </h2>
              <p className="mt-4 max-w-[720px] text-[16px] leading-[1.55] text-[#5d2a1a]/85 md:text-[17px]">
                {t('instantBody')}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/create"
                  className={buttonStyles({ variant: 'primary', size: 'lg' })}
                >
                  {t('instantCta')}
                </Link>
                <NextLink
                  href="/i/demo-inv-2026-0042"
                  className="inline-block py-2 text-[15px] font-[450] text-[#5d2a1a] underline underline-offset-4 transition-opacity hover:opacity-80"
                >
                  {t('ctaSecondary')} →
                </NextLink>
              </div>
            </Card>
          </ScrollReveal>
        </div>
      </section>

      {/* Section 4: Pricing Teaser (Fog White) */}
      <section className="bg-[#fafafb] py-14 md:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
          <ScrollReveal variant="rise" className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[580px]">
              <h2 className="font-serif-display text-[36px] font-normal leading-[1.2] tracking-[-0.015em] text-[#17191c] md:text-[44px]">
                {t('pricingTitle')}
              </h2>
              <p className="mt-3 text-[17px] leading-[1.45] text-[#777b86]">
                {t('pricingSubtitle')}
              </p>
            </div>
            <Link
              href="/pricing"
              className="text-[16px] font-normal text-[#17191c] underline-offset-4 hover:underline"
            >
              Compare plans →
            </Link>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <ScrollReveal variant="rise" delay={80} className="h-full">
            <Card variant="neutral" padding="lg" className="flex h-full flex-col justify-between">
              <div>
                <CategoryTag>Public beta</CategoryTag>
                <p className="mt-3 font-serif-display text-[44px] leading-none text-[#17191c] tabular-nums">
                  Rp 0
                  <span className="ml-2 font-sans text-[15px] text-[#777b86]">
                    / month
                  </span>
                </p>
                <ul className="mt-6 space-y-2.5 text-[15px] text-[#17191c]/85">
                  <li>· Unlimited clients and invoices</li>
                  <li>· Printable A4 PDF with NPWP, PPN &amp; PPh 23</li>
                  <li>· Xendit QRIS, Virtual Account &amp; e-wallet links</li>
                  <li>· English &amp; Bahasa Indonesia invoice documents</li>
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  href="/create"
                  className={buttonStyles({ variant: 'primary', size: 'md' })}
                >
                  {t('ctaPrimary')}
                </Link>
              </div>
            </Card>
            </ScrollReveal>

            <ScrollReveal variant="rise" delay={180} className="h-full">
            <Card variant="neutral" padding="lg" className="flex h-full flex-col justify-between">
              <div>
                <CategoryTag>Studio &amp; Teams · Roadmap</CategoryTag>
                <p className="mt-3 font-serif-display text-[44px] leading-none text-[#17191c]">
                  Planned
                </p>
                <ul className="mt-6 space-y-2.5 text-[15px] text-[#17191c]/85">
                  <li>· Planned: Multi-member workspaces and role permissions</li>
                  <li>· Planned: Recurring retainer schedules &amp; reminders</li>
                  <li>· Planned: Custom sender domain for invoice emails</li>
                  <li>· Planned: Accounting &amp; Faktur Pajak summary exports</li>
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  href="/pricing"
                  className={buttonStyles({ variant: 'ghost', size: 'md' })}
                >
                  View pricing details
                </Link>
              </div>
            </Card>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Section 5: Final 64px Serif CTA (Paper White) */}
      <section className="bg-white py-16 md:py-24">
        <ScrollReveal variant="blur-rise" duration={750} className="mx-auto max-w-[780px] px-4 text-center sm:px-6 lg:px-10">
          <h2 className="font-serif-display text-[36px] font-normal leading-[1.18] tracking-[-0.015em] text-[#17191c] sm:text-[44px] md:text-[56px] lg:text-[64px] lg:tracking-[-0.96px]">
            {t('finalCtaTitle')}
          </h2>
          <p className="mx-auto mt-5 max-w-[540px] text-[16px] leading-[1.45] text-[#777b86] sm:text-[17px]">
            {t('finalCtaSubtitle')}
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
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
      </section>
    </>
  );
}
