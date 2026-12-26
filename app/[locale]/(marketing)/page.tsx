import * as React from 'react';
import { setRequestLocale } from 'next-intl/server';
import { MarketingNav } from '@/components/layout/MarketingNav';
import { MarketingFooter } from '@/components/layout/MarketingFooter';
import { HeroSection } from '@/components/marketing/HeroSection';
import { LandingSections } from '@/components/marketing/LandingSections';

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <MarketingNav />
      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <HeroSection />
        <LandingSections />
      </main>
      <MarketingFooter />
    </div>
  );
}
