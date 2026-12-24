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
      ? 'Kebijakan Privasi Tagihin™ sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).'
      : 'Tagihin™ Privacy Policy in compliance with Indonesia Law No. 27 of 2022 on Personal Data Protection (UU PDP).',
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

  const subProcessors = [
    {
      name: 'Supabase',
      role: isId
        ? 'Autentikasi pengguna, basis data PostgreSQL, dan penyimpanan berkas'
        : 'User authentication, PostgreSQL database, and file storage',
      region: isId ? 'Singapura / AWS Asia Pasifik' : 'Singapore / AWS Asia-Pacific',
    },
    {
      name: 'Xendit',
      role: isId
        ? 'Pemrosesan pembayaran IDR (QRIS, Virtual Account, e-wallet, kartu lokal)'
        : 'Indonesian IDR payment processing (QRIS, Virtual Accounts, e-wallets, local cards)',
      region: isId ? 'Indonesia / Asia Tenggara' : 'Indonesia / Southeast Asia',
    },
    {
      name: 'Stripe',
      role: isId
        ? 'Pemrosesan pembayaran internasional (USD, SGD, EUR, AUD)'
        : 'International card payment processing (USD, SGD, EUR, AUD)',
      region: isId ? 'Global / Singapura & AS' : 'Global / Singapore & US',
    },
    {
      name: 'Resend',
      role: isId
        ? 'Pengiriman email transaksional (invoice, pengingat, dan kwitansi)'
        : 'Transactional email delivery (invoices, reminders, and receipts)',
      region: isId ? 'Global' : 'Global',
    },
    {
      name: 'Upstash',
      role: isId
        ? 'Pembatasan laju permintaan (rate-limiting) dan cache sementara'
        : 'API rate-limiting and ephemeral request caching',
      region: isId ? 'Global / Edge' : 'Global / Edge',
    },
    {
      name: 'Vercel',
      role: isId
        ? 'Hosting aplikasi web dan jaringan pengiriman konten (CDN)'
        : 'Web application hosting and edge content delivery network',
      region: isId ? 'Global / Edge' : 'Global / Edge',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <MarketingNav />

      <main className="mx-auto max-w-[760px] px-4 py-12 sm:px-6 md:py-20">
        <header className="border-b border-[#ececec] pb-8">
          <CategoryTag>
            {isId ? 'Legal · UU PDP' : 'Legal · UU PDP'}
          </CategoryTag>
          <h1 className="font-serif-display mt-3 text-[36px] font-normal leading-[1.15] tracking-[-0.02em] text-[#17191c] sm:text-[48px]">
            {isId ? 'Kebijakan Privasi' : 'Privacy Policy'}
          </h1>
          <p className="mt-4 text-[15px] text-[#6b6f7a]">
            {isId
              ? 'Berlaku efektif: 1 Januari 2026 · Pengendali Data: Tagihin™ by Winston Juliand'
              : 'Effective date: January 1, 2026 · Data Controller: Tagihin™ by Winston Juliand'}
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
                    Tagihin™ by Winston Juliand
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
                    Tagihin™ by Winston Juliand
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

          {/* 2. Operator / Data Controller Identity */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '2. Identitas Pengendali Data Pribadi'
                : '2. Data Controller Identity'}
            </h2>
            <Card variant="neutral" padding="md">
              <dl className="grid grid-cols-1 gap-3 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Penyelenggara Layanan' : 'Service Operator'}
                  </dt>
                  <dd className="mt-0.5 font-[480] text-[#17191c]">
                    Tagihin™ by Winston Juliand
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
                    {isId ? 'Dasar Hukum' : 'Governing Privacy Statute'}
                  </dt>
                  <dd className="mt-0.5 text-[#17191c]">
                    UU No. 27 Tahun 2022 (UU PDP)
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

          {/* 4. Purpose & Legal Basis */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '4. Tujuan & Dasar Pemrosesan Data'
                : '4. Purpose & Lawful Basis of Processing'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Berdasarkan Pasal 20 UU PDP, kami memproses data pribadi kamu berdasarkan pelaksanaan perjanjian layanan, persetujuan eksplisit kamu saat mendaftar atau menggunakan fitur tertentu, kepatuhan kewajiban hukum, dan kepentingan sah menjaga keamanan platform. Kami tidak pernah menjual data pribadimu atau data klienmu kepada pihak ketiga mana pun.'
                : 'Under Article 20 of UU PDP, we process personal data to perform our service contract with you, pursuant to your explicit consent, to comply with statutory obligations, and for our legitimate interest in maintaining platform security. We never sell your personal data or your clients’ data to third parties.'}
            </p>
          </section>

          {/* 5. Third-Party Sub-processors */}
          <section className="space-y-4">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '5. Prosesor Data Pihak Ketiga (Sub-processor)'
                : '5. Third-Party Sub-Processors'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Untuk mengoperasikan Tagihin secara andal dan aman, kami bekerja sama dengan penyedia infrastruktur tepercaya berikut yang bertindak sebagai prosesor data sesuai ruang lingkup masing-masing:'
                : 'To operate Tagihin reliably and securely, we rely on the following trusted infrastructure providers acting as data processors within their specific scopes:'}
            </p>
            <Card variant="neutral" padding="md">
              <ul className="divide-y divide-[#ececec]">
                {subProcessors.map((sp) => (
                  <li
                    key={sp.name}
                    className="flex flex-col gap-1 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <div>
                      <p className="text-[15px] font-[500] text-[#17191c]">
                        {sp.name}
                      </p>
                      <p className="text-[14px] text-[#6b6f7a]">{sp.role}</p>
                    </div>
                    <span className="shrink-0 text-[13px] text-[#777b86]">
                      {sp.region}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          {/* 6. Retention */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '6. Retensi Data' : '6. Data Retention'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kami menyimpan profil bisnis, data klien, invoice, dan riwayat pembayaran selama akunmu aktif agar catatan penagihanmu tetap dapat diakses kapan saja. Apabila kamu menghapus akun melalui menu Pengaturan, seluruh data akun beserta bisnis, klien, invoice, dan pembayaran di basis data produksi akan langsung dihapus secara permanen. Salinan cadangan (backup) terenkripsi pada penyedia basis data akan berotasi dan terhapus secara otomatis dalam maksimal 30 hari. Sebelum menghapus akun, kami sangat menyarankan kamu mengekspor salinan JSON datamu guna memenuhi kewajiban penyimpanan dokumen perpajakan dan pembukuan usaha (umumnya 10 tahun berdasarkan UU KUP Indonesia).'
                : 'We retain your business profile, clients, invoices, and payment records for as long as your account remains active so your billing history stays accessible. When you delete your account from Settings, your user account along with all associated business, client, invoice, and payment rows are permanently removed from our production database immediately. Encrypted database backups rotate out automatically within 30 days. Before deleting your account, we strongly recommend exporting a JSON copy of your records to satisfy statutory tax and bookkeeping retention obligations (typically up to 10 years under Indonesian tax law).'}
            </p>
          </section>

          {/* 7. Security */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '7. Keamanan Data' : '7. Data Security'}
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

          {/* 8. User Rights under UU PDP */}
          <section className="space-y-4">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '8. Hak Kamu Berdasarkan UU PDP'
                : '8. Your Rights Under UU PDP'}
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
                  ? 'Mengajukan pertanyaan, keberatan, atau permintaan pelindungan data resmi melalui email ke hello@tagihin.id.'
                  : 'Submit questions, consent withdrawals, or formal data protection requests by emailing hello@tagihin.id.'}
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

          {/* 9. Policy Updates */}
          <section className="space-y-3 border-t border-[#ececec] pt-8">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '9. Perubahan Kebijakan' : '9. Changes to This Policy'}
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
