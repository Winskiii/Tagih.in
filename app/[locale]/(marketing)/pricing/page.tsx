import * as React from 'react';
import NextLink from 'next/link';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { MarketingNav } from '@/components/layout/MarketingNav';
import { MarketingFooter } from '@/components/layout/MarketingFooter';
import { Card, CategoryTag } from '@/components/ui/Card';
import { buttonStyles } from '@/components/ui/Button';

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('landing');

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <section className="bg-white pb-16 pt-14 md:pt-20">
          <div className="mx-auto max-w-[1200px] px-6 lg:px-10">
            <div className="max-w-[700px]">
              <CategoryTag>Pricing</CategoryTag>
              <h1 className="font-serif-display mt-3 text-[44px] font-normal leading-[1.15] tracking-[-0.02em] text-[#17191c] md:text-[64px]">
                {t('pricingTitle')}
              </h1>
              <p className="mt-4 text-[18px] leading-[1.45] text-[#777b86]">
                {t('pricingSubtitle')}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
              <Card
                variant="neutral"
                padding="xl"
                className="flex flex-col justify-between"
              >
                <div>
                  <CategoryTag>Freelancers &amp; Studios</CategoryTag>
                  <h2 className="mt-2 text-[22px] font-[500] text-[#17191c]">
                    Public Beta
                  </h2>
                  <p className="mt-5 font-serif-display text-[56px] leading-none text-[#17191c] tabular-nums">
                    Rp 0
                    <span className="ml-2 font-sans text-[15px] text-[#777b86]">
                      / month
                    </span>
                  </p>
                  <p className="mt-3 text-[15px] text-[#6b6f7a]">
                    0% Tagihin platform fee. Only standard Xendit or Stripe
                    payment processing fees apply when a client pays online.
                  </p>
                  <ul className="mt-8 space-y-3 border-t border-[#e4e4e7] pt-6 text-[15px] text-[#17191c]">
                    <li>✓ Instant invoice creator at /create (no signup required)</li>
                    <li>✓ Unlimited clients &amp; invoices in your workspace</li>
                    <li>✓ Live split-screen editor &amp; A4 PDF download</li>
                    <li>✓ IDR, USD, SGD, EUR, and AUD support</li>
                    <li>✓ PPN 11% &amp; PPh 23 calculation aid</li>
                    <li>✓ Manual bank transfers &amp; partial payments</li>
                    <li>✓ Xendit (QRIS, VA, e-wallet) &amp; Stripe payment links</li>
                  </ul>
                </div>
                <div className="mt-10 flex flex-wrap gap-3">
                  <Link
                    href="/create"
                    className={buttonStyles({ variant: 'primary', size: 'lg' })}
                  >
                    {t('ctaPrimary')}
                  </Link>
                  <NextLink
                    href="/i/demo-inv-2026-0042"
                    className={buttonStyles({ variant: 'ghost', size: 'lg' })}
                  >
                    {t('ctaSecondary')}
                  </NextLink>
                </div>
              </Card>

              <Card
                variant="neutral"
                padding="xl"
                className="flex flex-col justify-between"
              >
                <div>
                  <CategoryTag>Growing Agencies · Roadmap</CategoryTag>
                  <h2 className="mt-2 text-[22px] font-[500] text-[#17191c]">
                    Studio Pro
                  </h2>
                  <p className="mt-5 font-serif-display text-[56px] leading-none text-[#17191c]">
                    Planned
                  </p>
                  <p className="mt-3 text-[15px] text-[#6b6f7a]">
                    Future paid tier currently on the roadmap (not yet available
                    for purchase) for agencies needing team collaboration and
                    scheduled retainers.
                  </p>
                  <ul className="mt-8 space-y-3 border-t border-[#e4e4e7] pt-6 text-[15px] text-[#17191c]/85">
                    <li>· Planned: Multi-seat workspaces &amp; accountant read-only access</li>
                    <li>· Planned: Automated overdue reminder schedules</li>
                    <li>· Planned: Recurring monthly retainer invoices</li>
                    <li>· Planned: Custom sender email domain &amp; white-label links</li>
                    <li>· Planned: Faktur Pajak summary exports</li>
                  </ul>
                </div>
                <div className="mt-10">
                  <Link
                    href="/login"
                    className={buttonStyles({ variant: 'ghost', size: 'lg' })}
                  >
                    Sign in to your workspace
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Single Accent Peach Callout on Paper White */}
        <section className="bg-white py-12 pb-24">
          <div className="mx-auto max-w-[1200px] px-6 lg:px-10">
            <Card variant="peach" padding="xl">
              <p className="text-[14px] text-[#5d2a1a]/75">
                Transparent pass-through fees
              </p>
              <h2 className="mt-2 text-[24px] font-[450] leading-[1.3] tracking-[-0.01em] text-[#5d2a1a] md:text-[26px]">
                Bank transfers are always completely free.
              </h2>
              <p className="mt-3 max-w-[740px] text-[16px] leading-[1.55] text-[#5d2a1a]/90">
                Every Tagihin invoice includes your BCA, Mandiri, or local bank
                details at no cost. When clients choose instant QRIS, Virtual
                Account, e-wallet, or international card checkout, funds settle
                directly to your connected Xendit or Stripe account.
              </p>
            </Card>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
