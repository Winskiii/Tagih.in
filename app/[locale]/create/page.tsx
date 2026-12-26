import * as React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { MarketingNav } from '@/components/layout/MarketingNav';
import { MarketingFooter } from '@/components/layout/MarketingFooter';
import { GuestInvoiceBuilder } from '@/components/invoice/GuestInvoiceBuilder';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isId = locale === 'id';

  const title = isId
    ? 'Buat Invoice Gratis Tanpa Daftar — Tagihin'
    : 'Free Instant Invoice Creator (No Signup) — Tagihin';
  const description = isId
    ? 'Buat invoice A4 profesional secara instan tanpa perlu membuat akun. Mendukung PPN 11%, PPh 23, IDR/USD/SGD/EUR/AUD, cetak PDF, dan tautan WhatsApp.'
    : 'Create a polished A4 invoice instantly without signing up. Supports PPN 11%, PPh 23 withholding, multi-currency, PDF download, and WhatsApp sharing.';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

export default async function CreateGuestInvoicePage({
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
        <GuestInvoiceBuilder />
      </main>
      <MarketingFooter />
    </div>
  );
}
