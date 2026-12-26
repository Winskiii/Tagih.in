import * as React from 'react';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  Landmark,
  QrCode,
  ShieldCheck,
  Smartphone,
  Zap,
} from 'lucide-react';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { MarketingNav } from '@/components/layout/MarketingNav';
import { MarketingFooter } from '@/components/layout/MarketingFooter';
import { Card, CategoryTag } from '@/components/ui/Card';
import { buttonStyles } from '@/components/ui/Button';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'id' }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isId = locale === 'id';
  return {
    title: isId ? 'Pembayaran Lokal Indonesia (IDR)' : 'Indonesian Local Payments (IDR)',
    description: isId
      ? 'Terima pembayaran invoice IDR via Xendit (QRIS, Virtual Account BCA, Mandiri, BNI, BRI, e-wallet, kartu lokal) dan transfer bank langsung gratis.'
      : 'Accept Indonesian Rupiah (IDR) invoice payments via Xendit (QRIS, BCA/Mandiri/BNI/BRI Virtual Accounts, e-wallets, local cards) and free bank transfers.',
  };
}

export default async function LocalPaymentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isId = locale === 'id';

  const paymentMethods = [
    {
      icon: QrCode,
      tag: isId ? 'Instan · IDR' : 'Instant · IDR',
      title: 'QRIS',
      body: isId
        ? 'Klien cukup pindai satu kode QR dari mobile banking atau e-wallet mana pun di Indonesia. Status invoice langsung berubah lunas otomatis.'
        : 'Clients scan a single QR code from any Indonesian mobile banking app or e-wallet. Invoices reconcile automatically once settled.',
      rails: ['BCA Mobile', 'Livin’ Mandiri', 'GoPay', 'OVO', 'DANA', 'ShopeePay'],
    },
    {
      icon: Building2,
      tag: isId ? 'Korporat · IDR' : 'Corporate · IDR',
      title: isId ? 'Virtual Account Bank' : 'Bank Virtual Accounts',
      body: isId
        ? 'Cocok untuk pembayaran perusahaan dan retainer bernominal besar. Nomor VA unik per invoice memverifikasi nominal secara otomatis.'
        : 'Built for company finance teams and larger retainers. Unique virtual account numbers per invoice verify exact amounts automatically.',
      rails: ['BCA VA', 'Mandiri VA', 'BNI VA', 'BRI VA', 'Permata VA'],
    },
    {
      icon: Smartphone,
      tag: isId ? 'Mobile · IDR' : 'Mobile · IDR',
      title: isId ? 'Dompet Digital (E-Wallet)' : 'Indonesian E-Wallets',
      body: isId
        ? 'Beri klien pilihan pembayaran cepat dari ponsel mereka melalui integrasi Xendit tanpa perlu mengetik nomor rekening manual.'
        : 'Give clients fast mobile checkout through Xendit without manually copying account numbers or sending transfer screenshots.',
      rails: ['OVO', 'DANA', 'LinkAja', 'AstraPay'],
    },
    {
      icon: CreditCard,
      tag: isId ? 'Kartu Lokal · IDR' : 'Local Cards · IDR',
      title: isId ? 'Kartu Kredit & Debit Lokal (Xendit)' : 'Local Credit & Debit Cards (Xendit)',
      body: isId
        ? 'Klien dapat membayar tagihan IDR menggunakan kartu Visa, Mastercard, atau JCB yang diterbitkan di Indonesia melalui halaman checkout aman Xendit.'
        : 'Clients can settle IDR invoices using Visa, Mastercard, or JCB cards directly through Xendit’s PCI-DSS compliant checkout page.',
      rails: ['IDR', 'Visa', 'Mastercard', 'JCB'],
    },
  ];

  const steps = [
    {
      step: '01',
      title: isId ? 'Buat & kirim satu tautan' : 'Create & share one link',
      desc: isId
        ? 'Setiap invoice memiliki halaman publik rapi lengkap dengan rincian pajak (PPN/PPh 23), tombol unduh PDF A4, dan opsi pembayaran.'
        : 'Every invoice includes a clean public page with tax breakdown (PPN/PPh 23), A4 PDF download, and payment options.',
    },
    {
      step: '02',
      title: isId ? 'Klien pilih cara bayar' : 'Client picks how to pay',
      desc: isId
        ? 'Klien bisa membayar langsung via QRIS, Virtual Account, e-wallet, kartu, atau transfer bank manual gratis ke rekeningmu.'
        : 'Clients pay online with QRIS, Virtual Account, e-wallet, or card — or transfer directly to your bank account at zero platform fee.',
    },
    {
      step: '03',
      title: isId ? 'Rekonsiliasi & kwitansi otomatis' : 'Automatic reconciliation & receipt',
      desc: isId
        ? 'Webhook terverifikasi dari Xendit langsung menandai invoice Lunas dan mengirimkan kwitansi PDF ke email klien.'
        : 'Verified webhooks from Xendit automatically mark the invoice Paid and email a PDF receipt to your client.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Hero */}
        <section className="bg-white pb-14 pt-12 md:pb-20 md:pt-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
            <ScrollReveal variant="blur-rise" className="max-w-[760px]">
              <CategoryTag>
                {isId ? 'Pembayaran Lokal Indonesia (IDR)' : 'Indonesian Local Payments (IDR)'}
              </CategoryTag>
              <h1 className="font-serif-display mt-3 text-[40px] font-normal leading-[1.15] tracking-[-0.02em] text-[#17191c] sm:text-[54px] md:text-[64px]">
                {isId
                  ? 'Terima pembayaran seperti klienmu biasa membayar.'
                  : 'Get paid the way your clients already pay.'}
              </h1>
              <p className="mt-5 max-w-[620px] text-[17px] leading-[1.55] text-[#777b86] md:text-[18px]">
                {isId
                  ? 'Tagihin menghubungkan invoice editorialmu dengan jalur pembayaran lokal Indonesia dalam Rupiah (IDR) melalui Xendit — QRIS, Virtual Account, e-wallet, kartu lokal — serta transfer bank langsung tanpa biaya platform.'
                  : 'Tagihin connects your editorial invoices with Indonesian Rupiah (IDR) local payment rails via Xendit — QRIS, Virtual Accounts, e-wallets, local cards — plus zero-fee direct bank transfers.'}
              </p>

              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/create"
                  className={buttonStyles({
                    variant: 'primary',
                    size: 'lg',
                    className: 'w-full sm:w-auto',
                  })}
                >
                  <span>
                    {isId ? 'Buat invoice sekarang — gratis' : 'Create invoice — free'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <NextLink
                  href="/i/demo-inv-2026-0042"
                  className={buttonStyles({
                    variant: 'ghost',
                    size: 'lg',
                    className: 'w-full sm:w-auto',
                  })}
                >
                  {isId ? 'Lihat contoh invoice publik' : 'See a sample invoice'}
                </NextLink>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Payment Methods Grid */}
        <section className="bg-[#fafafb] py-14 md:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-[620px]">
              <CategoryTag>
                {isId ? 'Jalur pembayaran' : 'Supported payment rails'}
              </CategoryTag>
              <h2 className="font-serif-display mt-2 text-[34px] font-normal leading-[1.2] tracking-[-0.015em] text-[#17191c] md:text-[44px]">
                {isId
                  ? 'Satu halaman invoice IDR untuk semua metode bayar lokal.'
                  : 'One IDR invoice page for every local Indonesian payment method.'}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {paymentMethods.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal
                    key={item.title}
                    variant="rise"
                    delay={idx * 80}
                    className="h-full"
                  >
                    <Card
                      variant="artifact"
                      padding="lg"
                      className="flex h-full flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#f2f2f3] text-[#17191c]">
                            <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                          </span>
                          <CategoryTag>{item.tag}</CategoryTag>
                        </div>
                        <h3 className="mt-5 text-[22px] font-[500] text-[#17191c]">
                          {item.title}
                        </h3>
                        <p className="mt-2.5 text-[15px] leading-[1.55] text-[#6b6f7a]">
                          {item.body}
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-2 border-t border-[#ececec] pt-4">
                        {item.rails.map((rail) => (
                          <span
                            key={rail}
                            className="inline-flex h-7 items-center rounded-full bg-[#f2f2f3] px-3 text-[12px] font-[450] text-[#17191c]"
                          >
                            {rail}
                          </span>
                        ))}
                      </div>
                    </Card>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* How Reconciliation Works */}
        <section className="bg-white py-14 md:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-[620px]">
              <CategoryTag>
                {isId ? 'Cara kerja' : 'How it works'}
              </CategoryTag>
              <h2 className="font-serif-display mt-2 text-[34px] font-normal leading-[1.2] tracking-[-0.015em] text-[#17191c] md:text-[44px]">
                {isId
                  ? 'Tanpa cek mutasi manual.'
                  : 'No more chasing transfer screenshots.'}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {steps.map((s, idx) => (
                <ScrollReveal
                  key={s.step}
                  variant="rise"
                  delay={idx * 90}
                  className="h-full"
                >
                  <Card variant="neutral" padding="lg" className="h-full">
                    <span className="font-serif-display text-[28px] text-[#777b86] tabular-nums">
                      {s.step}
                    </span>
                    <h3 className="mt-3 text-[19px] font-[500] text-[#17191c]">
                      {s.title}
                    </h3>
                    <p className="mt-2.5 text-[15px] leading-[1.55] text-[#6b6f7a]">
                      {s.desc}
                    </p>
                  </Card>
                </ScrollReveal>
              ))}
            </div>

            {/* Direct Bank Transfer + Security Highlight */}
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card variant="peach" padding="xl" className="lg:col-span-7">
                <div className="flex items-center gap-2 text-[#5d2a1a]">
                  <Landmark className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                  <span className="text-[14px] font-[500]">
                    {isId ? 'Transfer bank langsung — 0% biaya' : 'Direct bank transfer — 0% fee'}
                  </span>
                </div>
                <h3 className="font-serif-display mt-3 text-[28px] font-normal leading-[1.2] text-[#5d2a1a] sm:text-[32px]">
                  {isId
                    ? 'Rekening bank kamu selalu tampil jelas di setiap invoice.'
                    : 'Your bank details are always included on every invoice.'}
                </h3>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#5d2a1a]/85">
                  {isId
                    ? 'Tagihin tidak mengenakan biaya platform untuk transfer bank manual maupun pembuatan invoice instan. Biaya pemrosesan hanya berlaku jika klien memilih pembayaran online melalui Xendit.'
                    : 'Tagihin charges zero platform fee for direct bank transfers or instant invoices. Standard processing fees only apply when a client pays online through Xendit.'}
                </p>
              </Card>

              <Card variant="neutral" padding="xl" className="lg:col-span-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[#17191c]">
                    <ShieldCheck className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                    <span className="text-[14px] font-[500]">
                      {isId ? 'Keamanan pembayaran' : 'Payment security'}
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-[14.5px] leading-[1.5] text-[#6b6f7a]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#17191c]" aria-hidden="true" />
                      <span>
                        {isId
                          ? 'Verifikasi token callback & tanda tangan webhook Xendit.'
                          : 'Cryptographic webhook token verification for Xendit.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#17191c]" aria-hidden="true" />
                      <span>
                        {isId
                          ? 'Idempotensi pembayaran mencegah pencatatan ganda.'
                          : 'Idempotent payment processing prevents duplicate entries.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#17191c]" aria-hidden="true" />
                      <span>
                        {isId
                          ? 'Data kartu diproses langsung oleh penyedia berlisensi — tidak pernah disimpan di Tagihin.'
                          : 'Card credentials are handled directly by licensed providers — never stored by Tagihin.'}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6">
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1.5 text-[15px] font-[450] text-[#17191c] underline-offset-4 hover:underline"
                  >
                    <span>
                      {isId ? 'Lihat rincian harga →' : 'See pricing details →'}
                    </span>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
