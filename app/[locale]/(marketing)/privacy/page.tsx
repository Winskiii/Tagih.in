import * as React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { MarketingNav } from '@/components/layout/MarketingNav';
import { MarketingFooter } from '@/components/layout/MarketingFooter';
import { Card, CategoryTag } from '@/components/ui/Card';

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
    title: isId ? 'Kebijakan Privasi' : 'Privacy Policy',
    description: isId
      ? 'Kebijakan Privasi Tagihin™ sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP), termasuk audit SDK pihak ketiga, cookie, dan privasi anak (Pasal 25).'
      : 'Tagihin™ Privacy Policy aligned with Indonesia Law No. 27 of 2022 (UU PDP), including Third-Party SDK audit, cookies, guest invoices, and children’s privacy (Article 25).',
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isId = locale === 'id';

  const thirdPartySdks = [
    {
      name: 'Supabase',
      packages: '@supabase/supabase-js, @supabase/ssr',
      role: isId
        ? 'Autentikasi pengguna, basis data PostgreSQL, dan penyimpanan berkas'
        : 'User authentication, PostgreSQL database, and file storage',
      consent: isId ? 'Esensial (inti layanan)' : 'Essential (core service)',
      region: isId
        ? 'Singapura / AWS Asia Pasifik'
        : 'Singapore / AWS Asia-Pacific',
    },
    {
      name: 'Vercel',
      packages: '@vercel/analytics · Hosting & Edge CDN',
      role: isId
        ? 'Hosting aplikasi Next.js dan CDN (esensial); Vercel Web Analytics untuk statistik halaman agregat (hanya aktif jika kamu menyetujui analitik di Preferensi Cookie)'
        : 'Next.js web hosting & edge CDN (essential); Vercel Web Analytics for aggregate pageview metrics (loaded ONLY when you opt in via Cookie Consent)',
      consent: isId
        ? 'Analitik: Opt-in via Preferensi Cookie'
        : 'Analytics: Opt-in via Cookie Consent only',
      region: isId ? 'Global / Edge' : 'Global / Edge',
    },
    {
      name: 'Xendit',
      packages: 'Xendit Invoices REST API (api.xendit.co)',
      role: isId
        ? 'Pembuatan tautan pembayaran IDR (QRIS, Virtual Account, e-wallet, kartu lokal) dan penerimaan webhook pembayaran'
        : 'IDR payment links (QRIS, Virtual Accounts, e-wallets, local cards) and payment webhook reconciliation',
      consent: isId
        ? 'Saat pembayaran IDR online digunakan'
        : 'When online IDR payment links are used',
      region: isId ? 'Indonesia / Asia Tenggara' : 'Indonesia / Southeast Asia',
    },
    {
      name: 'Stripe',
      packages: 'stripe',
      role: isId
        ? 'Pembuatan tautan pembayaran mata uang asing (USD, SGD, EUR, AUD) dan penerimaan webhook pembayaran'
        : 'Foreign currency payment links (USD, SGD, EUR, AUD) and payment webhook reconciliation',
      consent: isId
        ? 'Saat pembayaran mata uang asing digunakan'
        : 'When foreign currency payment links are used',
      region: isId ? 'Global / Singapura & AS' : 'Global / Singapore & US',
    },
    {
      name: 'Resend',
      packages: 'resend',
      role: isId
        ? 'Pengiriman email transaksional (invoice, pengingat, dan kwitansi pembayaran)'
        : 'Transactional email delivery (invoices, reminders, and payment receipts)',
      consent: isId
        ? 'Saat pengiriman email invoice digunakan'
        : 'When transactional invoice emails are sent',
      region: isId ? 'Global' : 'Global',
    },
    {
      name: 'Upstash',
      packages: 'Upstash Redis REST API (rate limiting)',
      role: isId
        ? 'Pembatasan laju permintaan API (rate limiting) dan perlindungan dari penyalahgunaan'
        : 'API rate limiting and abuse protection on public endpoints and webhooks',
      consent: isId ? 'Esensial (keamanan)' : 'Essential (security)',
      region: isId ? 'Global / Edge' : 'Global / Edge',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <MarketingNav />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-[760px] px-4 py-12 sm:px-6 md:py-20 focus:outline-none"
      >
        <header className="border-b border-[#ececec] pb-8">
          <CategoryTag>
            {isId ? 'Legal · UU PDP' : 'Legal · UU PDP'}
          </CategoryTag>
          <h1 className="font-serif-display mt-3 text-[36px] font-normal leading-[1.15] tracking-[-0.02em] text-[#17191c] sm:text-[48px]">
            {isId ? 'Kebijakan Privasi' : 'Privacy Policy'}
          </h1>
          <p className="mt-4 text-[15px] text-[#6b6f7a]">
            {isId
              ? 'Berlaku efektif: 1 Januari 2026 · Pengendali Data: Tagihin™ — Dibangun & dioperasikan oleh Winston Juliand'
              : 'Effective date: January 1, 2026 · Data Controller: Tagihin™ — Built & operated by Winston Juliand'}
          </p>
        </header>

        <div className="mt-10 space-y-10 text-[16px] leading-[1.65] text-[#17191c]">
          {/* 1. Overview & UU PDP Compliance */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '1. Komitmen Pelindungan Data (UU PDP)'
                : '1. Commitment to Personal Data Protection (UU PDP)'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId ? (
                <>
                  Kebijakan Privasi ini menjelaskan bagaimana{' '}
                  <strong className="font-[500] text-[#17191c]">
                    Tagihin™ — Dibangun &amp; dioperasikan oleh Winston Juliand
                  </strong>{' '}
                  (&ldquo;Tagihin&rdquo;, &ldquo;kami&rdquo;) mengumpulkan,
                  menggunakan, menyimpan, dan melindungi data pribadi kamu saat
                  menggunakan layanan pembuatan invoice dan fasilitasi tautan
                  pembayaran Tagihin. Pengelolaan data kami dirancang selaras
                  dengan{' '}
                  <strong className="font-[500] text-[#17191c]">
                    Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data
                    Pribadi (UU PDP)
                  </strong>{' '}
                  Republik Indonesia beserta peraturan pelaksananya.
                </>
              ) : (
                <>
                  This Privacy Policy explains how{' '}
                  <strong className="font-[500] text-[#17191c]">
                    Tagihin™ — Built &amp; operated by Winston Juliand
                  </strong>{' '}
                  (&ldquo;Tagihin&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;)
                  collects, uses, stores, and protects personal data when you
                  use our invoicing software and payment link facilitation
                  services. Our practices are aligned with Indonesia&apos;s{' '}
                  <strong className="font-[500] text-[#17191c]">
                    Law No. 27 of 2022 on Personal Data Protection (UU PDP)
                  </strong>
                  .
                </>
              )}
            </p>
          </section>

          {/* 2. Operator / Business Details & Data Controller Identity */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '2. Detail Penyelenggara & Pengendali Data'
                : '2. Operator / Business Details & Data Controller'}
            </h2>
            <Card variant="neutral" padding="md">
              <dl className="grid grid-cols-1 gap-3 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Penyelenggara Layanan' : 'Service Operator'}
                  </dt>
                  <dd className="mt-0.5 font-[480] text-[#17191c]">
                    Tagihin™ — Winston Juliand
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Kontak Privasi & UU PDP' : 'Privacy & UU PDP Contact'}
                  </dt>
                  <dd className="mt-0.5 font-[480] text-[#17191c]">
                    <a
                      href="mailto:hello@tagihin.id"
                      className="underline underline-offset-4 hover:text-[#6b6f7a]"
                    >
                      hello@tagihin.id
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Yurisdiksi Utama' : 'Primary Jurisdiction'}
                  </dt>
                  <dd className="mt-0.5 text-[#17191c]">
                    Jakarta, Indonesia
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Sifat Layanan' : 'Nature of Service'}
                  </dt>
                  <dd className="mt-0.5 text-[#17191c]">
                    {isId
                      ? 'Perangkat lunak penagihan (bukan bank/konsultan pajak)'
                      : 'Invoicing software tool (not a bank or tax advisor)'}
                  </dd>
                </div>
              </dl>
            </Card>
          </section>

          {/* 3. Data Categories Collected */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '3. Kategori Data yang Kami Kumpulkan'
                : '3. Categories of Data We Collect'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kami hanya mengumpulkan data yang secara langsung diperlukan untuk menyelenggarakan layanan penagihan dan pembayaran:'
                : 'We collect only the information directly necessary to operate your invoicing and payment workflow:'}
            </p>
            <ul className="list-disc space-y-2.5 pl-5 text-[#17191c]/85">
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Data Akun:' : 'Account Information:'}
                </strong>{' '}
                {isId
                  ? 'Alamat email, nama lengkap, preferensi bahasa antarmuka (EN/ID), serta pengenal autentikasi yang dikelola oleh Supabase.'
                  : 'Email address, full name, interface language preference (EN/ID), and authentication identifiers managed via Supabase.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Profil Bisnis & Pajak:' : 'Business Profile & Tax Details:'}
                </strong>{' '}
                {isId
                  ? 'Nama bisnis, nama badan hukum, alamat usaha, nomor telepon, email penagihan, NPWP (opsional), konfigurasi PPN/PPh 23, dan rincian rekening bank untuk ditampilkan di invoice.'
                  : 'Business name, legal entity name, business address, phone number, billing email, NPWP (optional), PPN/PPh 23 tax rate defaults, and bank account details displayed on invoices.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Kontak Penagihan Klien:' : 'Client Billing Contacts:'}
                </strong>{' '}
                {isId
                  ? 'Nama kontak, nama perusahaan, email, alamat CC, nomor telepon/WhatsApp, alamat penagihan, dan NPWP klien yang kamu simpan untuk menerbitkan invoice.'
                  : 'Contact name, company name, email, CC recipients, phone/WhatsApp number, billing address, and client NPWP that you store to issue invoices.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Catatan Invoice & Pembayaran:' : 'Invoice & Payment Records:'}
                </strong>{' '}
                {isId
                  ? 'Nomor invoice, rincian item layanan, diskon, pajak, status pengiriman, riwayat aktivitas, jumlah pembayaran, metode pembayaran (transfer bank, QRIS, VA, kartu), dan referensi transaksi.'
                  : 'Invoice numbers, line items, discounts, taxes, delivery status, activity logs, payment amounts, payment methods (bank transfer, QRIS, VA, card), and transaction references.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Data Teknis Terbatas:' : 'Limited Technical Metadata:'}
                </strong>{' '}
                {isId
                  ? 'Log permintaan keamanan dan informasi pembatasan laju untuk mencegah penyalahgunaan tautan publik atau webhook.'
                  : 'Security logs and rate-limiting metadata strictly used to prevent abuse of public invoice links and payment webhooks.'}
              </li>
            </ul>
          </section>

          {/* 4. Guest Invoices (Instant Creator without Account) */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '4. Invoice Tamu (Pembuat Instan Tanpa Akun)'
                : '4. Guest Invoices (Instant Creator Without Account)'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId ? (
                <>
                  Saat kamu membuat invoice langsung melalui halaman{' '}
                  <Link
                    href="/create"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    Buat Invoice (/create)
                  </Link>{' '}
                  tanpa masuk ke akun, rincian yang kamu kirimkan (identitas
                  pengirim, data klien, item layanan, pajak, dan info transfer
                  bank opsional) disimpan di basis data PostgreSQL kami
                  (Supabase) agar kami dapat menghasilkan dokumen PDF A4 dan
                  tautan publik yang dapat dibagikan kepada klienmu.
                </>
              ) : (
                <>
                  When you create an invoice through the instant{' '}
                  <Link
                    href="/create"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    Invoice Creator (/create)
                  </Link>{' '}
                  without signing in, the details you submit (sender info,
                  client details, line items, tax rates, and optional bank
                  transfer info) are stored in our PostgreSQL database
                  (Supabase) solely to generate your A4 PDF and shareable
                  invoice link.
                </>
              )}
            </p>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kamu dapat mengklaim invoice tamu ke dalam akun Tagihin kapan saja menggunakan tautan klaim untuk mengelolanya di dashboard. Jika kamu tidak membuat akun dan ingin meminta perbaikan atau penghapusan invoice tamu berdasarkan UU PDP, kirim email ke hello@tagihin.id dengan menyertakan tautan atau nomor invoice terkait.'
                : 'You may claim a guest invoice into a registered Tagihin account at any time using its claim link so you can manage or delete it from your dashboard. If you choose not to create an account and wish to request correction or deletion of a guest invoice under UU PDP, email hello@tagihin.id with the invoice link or number.'}
            </p>
          </section>

          {/* 5. Purpose & Legal Basis */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '5. Tujuan & Dasar Pemrosesan Data'
                : '5. Purpose & Lawful Basis of Processing'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Berdasarkan Pasal 20 UU PDP, kami memproses data pribadi kamu berdasarkan pelaksanaan perjanjian layanan, persetujuan eksplisit kamu saat mendaftar atau mengaktifkan fitur opsional (seperti analitik), kepatuhan kewajiban hukum, dan kepentingan sah menjaga keamanan platform. Kami tidak pernah menjual data pribadimu atau data klienmu kepada pihak ketiga mana pun.'
                : 'Under Article 20 of UU PDP, we process personal data to perform our service contract with you, pursuant to your explicit consent (such as opt-in analytics), to comply with statutory obligations, and for our legitimate interest in maintaining platform security. We never sell your personal data or your clients’ data to third parties.'}
            </p>
          </section>

          {/* 6. Third-Party SDK & Service Audit */}
          <section className="space-y-4">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '6. Audit SDK & Layanan Pihak Ketiga (Sub-processor)'
                : '6. Third-Party SDK & Service Audit (Sub-Processors)'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Berikut adalah daftar lengkap seluruh SDK dan layanan eksternal yang digunakan oleh Tagihin beserta ruang lingkup pemrosesan datanya:'
                : 'Below is a complete audit of every external SDK and third-party service used by Tagihin along with its data processing scope:'}
            </p>
            <Card variant="neutral" padding="md">
              <ul className="divide-y divide-[#ececec]">
                {thirdPartySdks.map((sdk) => (
                  <li
                    key={sdk.name}
                    className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[15px] font-[500] text-[#17191c]">
                        {sdk.name}
                      </p>
                      <span className="text-[12px] text-[#777b86]">
                        {sdk.region}
                      </span>
                    </div>
                    <p className="font-mono text-[12px] text-[#6b6f7a]">
                      {sdk.packages}
                    </p>
                    <p className="text-[14px] text-[#17191c]/85">{sdk.role}</p>
                    <p className="text-[12px] font-[450] text-[#6b6f7a]">
                      {isId ? 'Status: ' : 'Scope: '}
                      {sdk.consent}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
            <Card variant="paper" padding="md">
              <p className="text-[14px] font-[500] text-[#17191c]">
                {isId
                  ? 'Pustaka Lokal (Tanpa Pengiriman Data ke Pihak Ketiga)'
                  : 'Local-Only Libraries (Zero External Data Transmission)'}
              </p>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-[#6b6f7a]">
                {isId
                  ? 'Pembuatan dokumen PDF (pdfkit, @react-pdf/renderer), komponen antarmuka (@radix-ui/*), grafik (recharts), ikon (lucide-react), drag-and-drop (@dnd-kit/*), pengelolaan formulir (react-hook-form), utilitas tanggal/angka (date-fns, decimal.js-light), lokalisasi (next-intl), dan validasi skema (zod) seluruhnya berjalan secara lokal di browser kamu atau di server aplikasi Tagihin tanpa mengirimkan data ke server pihak ketiga.'
                  : 'PDF rendering (pdfkit, @react-pdf/renderer), UI primitives (@radix-ui/*), charts (recharts), icons (lucide-react), drag-and-drop (@dnd-kit/*), form utilities (react-hook-form), date/decimal math (date-fns, decimal.js-light), localization (next-intl), and schema validation (zod) all execute locally in your browser or on Tagihin’s application server without transmitting data to third-party servers.'}
              </p>
            </Card>
          </section>

          {/* 7. Cookies & Consent Preferences */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '7. Cookie & Preferensi Persetujuan'
                : '7. Cookies & Consent Preferences'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kami memisahkan penyimpanan peramban menjadi dua kategori yang jelas:'
                : 'We separate browser storage and cookies into two clear categories:'}
            </p>
            <ul className="list-disc space-y-2 pl-5 text-[#17191c]/85">
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Cookie & Penyimpanan Esensial (Selalu Aktif):'
                    : 'Essential Cookies & Storage (Always Active):'}
                </strong>{' '}
                {isId
                  ? 'Digunakan untuk menjaga sesi autentikasi Supabase, menyimpan preferensi tema tampilan (terang/gelap), bahasa (EN/ID), draf formulir lokal di browser kamu, serta pilihan persetujuan cookie milikmu.'
                  : 'Required for Supabase authentication sessions, light/dark theme preference, language (EN/ID), local browser form drafts, and storing your cookie consent choice.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Analitik Opsional — Vercel Web Analytics (Nonaktif Secara Bawaan):'
                    : 'Optional Analytics — Vercel Web Analytics (Off by Default):'}
                </strong>{' '}
                {isId
                  ? 'Skrip @vercel/analytics tidak dimuat sampai kamu secara eksplisit memilih "Terima semua" atau mengaktifkannya melalui dialog Preferensi Cookie. Kami tidak memasang piksel iklan maupun pelacak lintas situs.'
                  : 'The @vercel/analytics script is never loaded unless you explicitly click "Accept all" or enable it in Cookie Preferences. We do not use advertising pixels or cross-site trackers.'}
              </li>
            </ul>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kamu dapat mengubah atau mencabut persetujuan analitik kapan saja dengan mengklik tombol "Preferensi cookie" di bagian footer situs.'
                : 'You can update or revoke your analytics consent at any time by clicking "Cookie preferences" in the website footer.'}
            </p>
          </section>

          {/* 8. Children's Privacy & Age Consent (UU PDP Pasal 25) */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '8. Privasi Anak & Persetujuan Usia (UU PDP Pasal 25)'
                : '8. Children’s Privacy & Age Consent (UU PDP Article 25)'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Tagihin ditujukan bagi pengguna berusia minimal 18 tahun (atau pengguna di bawah 18 tahun yang telah memperoleh persetujuan dan pengawasan terverifikasi dari orang tua atau wali yang sah sesuai Pasal 25 UU PDP). Kami tidak dengan sengaja mengumpulkan data pribadi anak di bawah usia 18 tahun tanpa otorisasi orang tua atau wali.'
                : 'Tagihin is intended for business and freelance invoicing by individuals aged 18 years or older (or minors acting with verifiable consent and supervision from a parent or legal guardian, in accordance with Article 25 of Indonesia’s UU PDP). We do not knowingly collect personal data from children under 18 without verifiable parental or guardian authorization.'}
            </p>
            <p className="text-[#17191c]/85">
              {isId ? (
                <>
                  Apabila kamu adalah orang tua atau wali yang mengetahui bahwa
                  anak di bawah usia 18 tahun telah menyerahkan data pribadi ke
                  Tagihin tanpa persetujuanmu, silakan hubungi kami segera di{' '}
                  <a
                    href="mailto:hello@tagihin.id"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    hello@tagihin.id
                  </a>{' '}
                  untuk pemeriksaan atau penghapusan data secara segera.
                </>
              ) : (
                <>
                  If you are a parent or legal guardian and believe a child
                  under 18 has provided personal data to Tagihin without your
                  consent, please contact us immediately at{' '}
                  <a
                    href="mailto:hello@tagihin.id"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    hello@tagihin.id
                  </a>{' '}
                  for prompt verification and erasure.
                </>
              )}
            </p>
          </section>

          {/* 9. Retention */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '9. Retensi Data' : '9. Data Retention'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kami menyimpan profil bisnis, data klien, invoice, dan riwayat pembayaran selama akunmu aktif agar catatan penagihanmu tetap dapat diakses kapan saja. Apabila kamu menghapus akun melalui menu Pengaturan, seluruh data akun beserta bisnis, klien, invoice, dan pembayaran di basis data produksi akan langsung dihapus secara permanen. Salinan cadangan (backup) terenkripsi pada penyedia basis data akan berotasi dan terhapus secara otomatis dalam maksimal 30 hari. Sebelum menghapus akun, kami sangat menyarankan kamu mengekspor salinan JSON datamu guna memenuhi kewajiban penyimpanan dokumen perpajakan dan pembukuan usaha (umumnya 10 tahun berdasarkan UU KUP Indonesia).'
                : 'We retain your business profile, clients, invoices, and payment records for as long as your account remains active so your billing history stays accessible. When you delete your account from Settings, your user account along with all associated business, client, invoice, and payment rows are permanently removed from our production database immediately. Encrypted database backups rotate out automatically within 30 days. Before deleting your account, we strongly recommend exporting a JSON copy of your records to satisfy statutory tax and bookkeeping retention obligations (typically up to 10 years under Indonesian tax law).'}
            </p>
          </section>

          {/* 10. Security */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '10. Keamanan Data' : '10. Data Security'}
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[#17191c]/85">
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Enkripsi Transmisi (TLS):' : 'Encryption in Transit (TLS):'}
                </strong>{' '}
                {isId
                  ? 'Seluruh komunikasi antara peramban kamu, server Tagihin, dan penyedia pembayaran dienkripsi menggunakan HTTPS/TLS modern.'
                  : 'All traffic between your browser, Tagihin servers, and payment providers is encrypted using modern HTTPS/TLS.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Isolasi Basis Data (Row-Level Security / RLS):'
                    : 'Tenant Isolation (Row-Level Security / RLS):'}
                </strong>{' '}
                {isId
                  ? 'Basis data PostgreSQL kami menerapkan kebijakan Row-Level Security sehingga setiap pengguna hanya dapat mengakses data bisnis miliknya sendiri.'
                  : 'Our PostgreSQL database enforces strict Row-Level Security policies ensuring each authenticated account can only access its own business records.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Tanpa Penyimpanan Data Kartu Mentah:'
                    : 'No Raw Payment Card Storage:'}
                </strong>{' '}
                {isId
                  ? 'Tagihin tidak pernah menerima, memproses secara langsung, atau menyimpan nomor kartu kredit/debit mentah, kode CVV, maupun kredensial perbankan klien. Seluruh instrumen pembayaran diproses langsung oleh Xendit dan Stripe yang tersertifikasi PCI-DSS.'
                  : 'Tagihin never receives, touches, or stores raw credit/debit card numbers, CVV codes, or client banking credentials. All payment instruments are handled directly by PCI-DSS compliant processors Xendit and Stripe.'}
              </li>
            </ul>
          </section>

          {/* 11. User Rights under UU PDP */}
          <section className="space-y-4">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '11. Hak Kamu Berdasarkan UU PDP'
                : '11. Your Rights Under UU PDP'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Sebagai Subjek Data Pribadi berdasarkan UU PDP, kamu memiliki hak penuh atas datamu, termasuk:'
                : 'As a Personal Data Subject under Indonesia’s UU PDP, you have the following rights over your data:'}
            </p>
            <ul className="list-disc space-y-2 pl-5 text-[#17191c]/85">
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Hak Akses & Perbaikan:' : 'Right of Access & Correction:'}
                </strong>{' '}
                {isId
                  ? 'Melihat dan memperbarui profil bisnis, klien, serta informasi akunmu kapan saja melalui Pengaturan.'
                  : 'View and update your account, business profile, and client records at any time in Settings.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Hak Portabilitas Data (Ekspor JSON):'
                    : 'Right to Data Portability (JSON Export):'}
                </strong>{' '}
                {isId
                  ? 'Mengunduh salinan lengkap dan terstruktur (format JSON) berisi profil bisnis, rekening bank, tarif pajak, klien, invoice, dan riwayat pembayaranmu langsung dari Pengaturan → Akun.'
                  : 'Download a complete, machine-readable JSON export of your profile, business, bank accounts, tax rates, clients, invoices, and payments directly from Settings → Account.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Hak Penghapusan (Hapus Akun):'
                    : 'Right to Erasure (Delete Account):'}
                </strong>{' '}
                {isId
                  ? 'Menghapus akun dan seluruh catatan bisnismu secara permanen kapan saja melalui Pengaturan → Akun.'
                  : 'Permanently delete your account and all associated business records at any time from Settings → Account.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Hak Menarik Persetujuan & Pengaduan:'
                    : 'Right to Withdraw Consent & Inquire:'}
                </strong>{' '}
                {isId
                  ? 'Mengubah preferensi cookie kapan saja atau mengajukan permintaan pelindungan data resmi melalui email ke hello@tagihin.id.'
                  : 'Change cookie preferences anytime or submit formal data protection requests by emailing hello@tagihin.id.'}
              </li>
            </ul>

            <Card variant="peach" padding="md">
              <p className="text-[15px] font-[480] text-[#5d2a1a]">
                {isId
                  ? 'Kelola datamu secara mandiri kapan saja'
                  : 'Self-service data controls'}
              </p>
              <p className="mt-1 text-[14px] leading-[1.55] text-[#5d2a1a]/85">
                {isId ? (
                  <>
                    Kamu dapat mengekspor seluruh datamu ke JSON atau menghapus
                    akun secara permanen melalui{' '}
                    <Link
                      href="/app/settings"
                      className="font-[500] text-[#5d2a1a] underline underline-offset-4"
                    >
                      Pengaturan Akun
                    </Link>
                    , atau menghubungi kami di{' '}
                    <a
                      href="mailto:hello@tagihin.id"
                      className="font-[500] text-[#5d2a1a] underline underline-offset-4"
                    >
                      hello@tagihin.id
                    </a>
                    .
                  </>
                ) : (
                  <>
                    You can export your complete dataset to JSON or permanently
                    delete your account directly inside{' '}
                    <Link
                      href="/app/settings"
                      className="font-[500] text-[#5d2a1a] underline underline-offset-4"
                    >
                      Account Settings
                    </Link>
                    , or contact us anytime at{' '}
                    <a
                      href="mailto:hello@tagihin.id"
                      className="font-[500] text-[#5d2a1a] underline underline-offset-4"
                    >
                      hello@tagihin.id
                    </a>
                    .
                  </>
                )}
              </p>
            </Card>
          </section>

          {/* 12. Policy Updates */}
          <section className="space-y-3 border-t border-[#ececec] pt-8">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '12. Perubahan Kebijakan' : '12. Changes to This Policy'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu untuk menyesuaikan perkembangan fitur maupun regulasi UU PDP. Tanggal berlaku efektif di bagian atas halaman ini akan selalu diperbarui apabila terdapat perubahan signifikan.'
                : 'We may update this Privacy Policy periodically to reflect product improvements or updates to UU PDP implementing regulations. Whenever material changes occur, we will update the effective date at the top of this page.'}
            </p>
            <p className="text-[14px] text-[#6b6f7a]">
              {isId ? 'Lihat juga: ' : 'See also: '}
              <Link
                href="/terms"
                className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
              >
                {isId ? 'Syarat & Ketentuan' : 'Terms of Service'}
              </Link>
            </p>
          </section>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
