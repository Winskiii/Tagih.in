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
    title: isId ? 'Syarat & Ketentuan' : 'Terms of Service',
    description: isId
      ? 'Syarat dan Ketentuan penggunaan layanan invoice dan tautan pembayaran Tagihin™ by Winston Juliand.'
      : 'Terms of Service governing the use of Tagihin™ invoicing and payment link facilitation by Winston Juliand.',
  };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isId = locale === 'id';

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
            {isId ? 'Legal · Ketentuan Layanan' : 'Legal · Terms'}
          </CategoryTag>
          <h1 className="font-serif-display mt-3 text-[36px] font-normal leading-[1.15] tracking-[-0.02em] text-[#17191c] sm:text-[48px]">
            {isId ? 'Syarat & Ketentuan' : 'Terms of Service'}
          </h1>
          <p className="mt-4 text-[15px] text-[#6b6f7a]">
            {isId
              ? 'Berlaku efektif: 1 Januari 2026 · Pengelola: Tagihin™ — Dibangun & dioperasikan oleh Winston Juliand'
              : 'Effective date: January 1, 2026 · Operator: Tagihin™ — Built & operated by Winston Juliand'}
          </p>
        </header>

        <div className="mt-10 space-y-10 text-[16px] leading-[1.65] text-[#17191c]">
          {/* 1. Service Scope */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '1. Ruang Lingkup Layanan' : '1. Scope of Service'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId ? (
                <>
                  <strong className="font-[500] text-[#17191c]">
                    Tagihin™ by Winston Juliand
                  </strong>{' '}
                  menyediakan perangkat lunak pembuatan invoice bergaya
                  editorial, pembuatan dokumen PDF A4, pengelolaan daftar klien,
                  pencatatan status pembayaran, serta fasilitasi tautan
                  pembayaran daring untuk freelancer, studio kreatif, dan bisnis
                  kecil. Dengan mengakses atau menggunakan Tagihin, kamu setuju
                  untuk terikat pada Syarat &amp; Ketentuan ini serta{' '}
                  <Link
                    href="/privacy"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    Kebijakan Privasi
                  </Link>{' '}
                  kami.
                </>
              ) : (
                <>
                  <strong className="font-[500] text-[#17191c]">
                    Tagihin™ by Winston Juliand
                  </strong>{' '}
                  provides editorial invoicing software, A4 PDF document
                  generation, client directory management, payment tracking, and
                  online payment link facilitation for freelancers, studios, and
                  small businesses. By accessing or using Tagihin, you agree to
                  be bound by these Terms of Service and our{' '}
                  <Link
                    href="/privacy"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    Privacy Policy
                  </Link>
                  .
                </>
              )}
            </p>
          </section>

          {/* 2. Eligibility & Age Consent (18+ / Guardian Consent) */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '2. Kelayakan Pengguna & Persetujuan Usia (18+ / Wali)'
                : '2. Eligibility & Age Consent (18+ / Guardian Consent)'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Layanan Tagihin ditujukan bagi individu yang berusia minimal 18 tahun atau memiliki kecakapan hukum untuk membuat perjanjian bisnis yang mengikat di yurisdiksi tempat tinggalnya. Apabila kamu berusia di bawah 18 tahun, kamu hanya dapat mendaftar atau menggunakan Tagihin dengan persetujuan dan pengawasan terverifikasi dari orang tua atau wali yang sah sesuai Pasal 25 UU PDP Republik Indonesia. Dengan mendaftar atau menggunakan layanan, kamu menyatakan telah memenuhi persyaratan usia atau persetujuan wali tersebut.'
                : 'Tagihin is intended for individuals who are at least 18 years old or have legal capacity to enter into binding commercial agreements in their jurisdiction. If you are under 18 years of age, you may only register or use Tagihin with the verifiable consent and supervision of a parent or legal guardian, consistent with Article 25 of Indonesia’s Personal Data Protection Law (UU PDP). By creating an account or using the service, you represent that you meet this eligibility requirement.'}
            </p>
          </section>

          {/* 3. Guest Invoice Creation */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '3. Pembuatan Invoice Tamu Tanpa Akun'
                : '3. Guest Invoice Creation'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId ? (
                <>
                  Melalui pembuat invoice instan di{' '}
                  <Link
                    href="/create"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    /create
                  </Link>
                  , kamu dapat menyusun invoice, mengunduh PDF A4, dan membuat
                  tautan publik tanpa mendaftar akun terlebih dahulu. Kamu
                  bertanggung jawab penuh atas kebenaran data, legalitas
                  transaksi, serta kerahasiaan tautan publik yang kamu bagikan
                  kepada klienmu. Invoice tamu dapat diklaim ke dalam akun
                  Tagihin kapan saja, atau diminta untuk dihapus melalui{' '}
                  <a
                    href="mailto:hello@tagihin.id"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    hello@tagihin.id
                  </a>
                  .
                </>
              ) : (
                <>
                  Through the instant invoice builder at{' '}
                  <Link
                    href="/create"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    /create
                  </Link>
                  , you may compose an invoice, download an A4 PDF, and generate
                  a shareable link without registering an account first. You are
                  solely responsible for the accuracy and legality of the
                  invoice content and for sharing the generated link only with
                  intended recipients. Guest invoices may later be claimed into
                  a Tagihin account, or requested for deletion via{' '}
                  <a
                    href="mailto:hello@tagihin.id"
                    className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
                  >
                    hello@tagihin.id
                  </a>
                  .
                </>
              )}
            </p>
          </section>

          {/* 4. User Responsibilities & Tax Compliance */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '4. Tanggung Jawab Pengguna & Kepatuhan Pajak'
                : '4. User Responsibilities & Tax Compliance'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kamu bertanggung jawab penuh atas keakuratan informasi akun, identitas bisnis, rekening bank, serta setiap invoice yang kamu terbitkan melalui Tagihin:'
                : 'You are solely responsible for the accuracy of your account details, business identity, bank accounts, and every invoice you issue through Tagihin:'}
            </p>
            <ul className="list-disc space-y-2 pl-5 text-[#17191c]/85">
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId
                    ? 'Kepatuhan PPN, PPh 23 & e-Faktur:'
                    : 'PPN, PPh 23 & e-Faktur Compliance:'}
                </strong>{' '}
                {isId
                  ? 'Perhitungan tarif pajak (termasuk PPN 11%/12% dan pemotongan PPh 23) yang tersedia di Tagihin bersifat alat bantu hitung. Kamu bertanggung jawab penuh untuk memverifikasi kelayakan status Pengusaha Kena Pajak (PKP), kebenaran NPWP, penerbitan e-Faktur/Faktur Pajak resmi di sistem Direktorat Jenderal Pajak (DJP), pemotongan bukti potong, serta pelaporan SPT sesuai hukum perpajakan Indonesia.'
                  : 'Tax calculations inside Tagihin (including PPN VAT and PPh 23 withholding) are provided purely as calculation aids. You remain solely responsible for verifying PKP status, NPWP accuracy, official e-Faktur / Faktur Pajak issuance with the Indonesian Directorate General of Taxes (DJP), withholding certificates, and tax filings.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Bukan Nasihat Pajak atau Hukum:' : 'Not Tax or Legal Advice:'}
                </strong>{' '}
                {isId
                  ? 'Tagihin bukan konsultan pajak, akuntan publik, maupun lembaga keuangan, dan tidak memberikan nasihat pajak atau hukum.'
                  : 'Tagihin is not a tax advisor, accounting firm, or financial institution and does not provide tax, accounting, or legal advice.'}
              </li>
              <li>
                <strong className="font-[500] text-[#17191c]">
                  {isId ? 'Keamanan Kredensial:' : 'Account Security:'}
                </strong>{' '}
                {isId
                  ? 'Kamu wajib menjaga kerahasiaan akses email masuk dan perangkat yang digunakan untuk mengelola ruang kerja Tagihin milikmu.'
                  : 'You are responsible for safeguarding your login email access and any devices signed into your Tagihin workspace.'}
              </li>
            </ul>
          </section>

          {/* 5. Payment Processing, Settlement & Refunds */}
          <section className="space-y-4">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '5. Pemrosesan Pembayaran, Penyelesaian Dana & Pengembalian Dana (Refund)'
                : '5. Payment Processing, Settlement & Refund Disclaimer'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Tagihin memfasilitasi pembuatan tautan pembayaran daring melalui penyedia jasa pembayaran pihak ketiga berlisensi, yaitu Xendit (untuk pembayaran IDR melalui QRIS, Virtual Account, e-wallet, dan kartu lokal) serta Stripe (untuk mata uang internasional seperti USD, SGD, EUR, dan AUD).'
                : 'Tagihin facilitates online payment links through licensed third-party payment service providers: Xendit (for Indonesian Rupiah payments via QRIS, Virtual Accounts, e-wallets, and local cards) and Stripe (for international currencies such as USD, SGD, EUR, and AUD).'}
            </p>
            <Card variant="peach" padding="md">
              <p className="text-[15px] font-[480] text-[#5d2a1a]">
                {isId
                  ? 'Ketentuan Penting Pembayaran & Refund'
                  : 'Important Payment, Settlement & Refund Terms'}
              </p>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-[14px] leading-[1.55] text-[#5d2a1a]/85">
                <li>
                  {isId
                    ? 'Tagihin bertindak semata-mata sebagai penyedia perangkat lunak penagihan dan tidak menyimpan, menampung, atau mengelola dana merchant. Seluruh pemrosesan dan pencairan dana (settlement) tunduk pada ketentuan, jadwal, biaya transaksi, serta verifikasi KYC/AML dari Xendit atau Stripe.'
                    : 'Tagihin acts solely as invoicing software and does not custody, pool, or hold merchant funds. All payment processing, fees, settlement schedules, and KYC/AML checks are governed directly by Xendit or Stripe.'}
                </li>
                <li>
                  {isId
                    ? 'Pengembalian dana (refund), pembatalan transaksi, penyesuaian tagihan, dan sengketa pembayaran (chargeback/dispute) ditangani secara langsung antara penerbit invoice (merchant/pengguna) dan klien pembayar. Tagihin bukan pihak dalam perjanjian jasa atau jual beli antara merchant dan kliennya.'
                    : 'Refunds, billing adjustments, cancellations, and payment disputes or chargebacks are handled directly between the invoicing merchant (user) and their paying client. Tagihin is not a party to the underlying commercial contract between merchant and client.'}
                </li>
                <li>
                  {isId
                    ? 'Pembayaran melalui transfer bank manual dilakukan sepenuhnya di luar sistem Tagihin secara langsung ke rekening bank yang dicantumkan oleh merchant pada invoice.'
                    : 'Manual bank transfers listed on an invoice occur entirely outside Tagihin directly between the client and the merchant’s bank account.'}
                </li>
              </ul>
            </Card>
          </section>

          {/* 6. Acceptable Use */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '6. Penggunaan yang Diperbolehkan' : '6. Acceptable Use'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kamu setuju untuk tidak menggunakan Tagihin untuk menerbitkan invoice fiktif, aktivitas penipuan, pencucian uang, perjudian ilegal, penjualan barang atau jasa yang melanggar hukum Indonesia maupun kebijakan Xendit/Stripe, pengiriman spam massal, atau upaya mengganggu keamanan dan ketersediaan layanan. Kami berhak menangguhkan atau menghentikan akun atau menghapus invoice tamu yang melanggar ketentuan ini.'
                : 'You agree not to use Tagihin for fictitious invoicing, fraud, money laundering, illegal gambling, prohibited goods or services under Indonesian law or Xendit/Stripe acceptable use policies, unsolicited bulk email spam, or attempts to disrupt platform security or availability. We reserve the right to suspend or terminate accounts or remove guest invoices that violate this policy.'}
            </p>
          </section>

          {/* 7. Data Ownership & Termination */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '7. Kepemilikan Data & Penghentian Akun'
                : '7. Data Ownership & Account Deletion'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Kamu tetap memiliki hak penuh atas seluruh data bisnis, data klien, dan dokumen invoice yang kamu buat di Tagihin. Kamu dapat mengekspor seluruh datamu dalam format JSON atau menghapus akunmu secara permanen kapan saja melalui halaman Pengaturan Akun.'
                : 'You retain full ownership of all business profiles, client records, and invoice data you create in Tagihin. You may export your complete data in JSON format or permanently delete your account at any time from Account Settings.'}
            </p>
          </section>

          {/* 8. Limitation of Liability */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId ? '8. Batasan Tanggung Jawab' : '8. Limitation of Liability'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Layanan Tagihin disediakan sebagaimana adanya ("as is") dan sebagaimana tersedia ("as available"), termasuk selama masa beta publik. Sejauh diizinkan oleh hukum yang berlaku, Tagihin™ by Winston Juliand tidak bertanggung jawab atas kerugian tidak langsung, kehilangan keuntungan, denda pajak, keterlambatan pencairan dana oleh penyedia pembayaran pihak ketiga, maupun kegagalan bayar dari klien kamu. Total tanggung jawab kumulatif kami atas klaim apa pun yang timbul dari penggunaan layanan tidak akan melebihi total biaya langganan platform yang telah kamu bayarkan kepada Tagihin dalam 12 bulan terakhir (atau Rp 1.000.000 apabila kamu menggunakan paket gratis).'
                : 'Tagihin is provided on an "as is" and "as available" basis, including during public beta. To the maximum extent permitted by applicable law, Tagihin™ by Winston Juliand shall not be liable for any indirect or consequential damages, lost profits, tax penalties, third-party payment provider settlement delays, or non-payment by your clients. Our aggregate liability for any claim arising out of or relating to the service shall not exceed the platform subscription fees you paid to Tagihin in the preceding 12 months (or IDR 1,000,000 if you are on the free tier).'}
            </p>
          </section>

          {/* 9. Governing Law */}
          <section className="space-y-3">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '9. Hukum yang Berlaku & Penyelesaian Sengketa'
                : '9. Governing Law & Dispute Resolution'}
            </h2>
            <p className="text-[#17191c]/85">
              {isId
                ? 'Syarat & Ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Republik Indonesia. Setiap perselisihan yang timbul akan diupayakan terlebih dahulu melalui musyawarah secara damai dalam waktu 30 hari kalender. Apabila tidak tercapai kesepakatan, perselisihan akan diselesaikan melalui pengadilan yang berwenang di Jakarta Selatan, Republik Indonesia.'
                : 'These Terms of Service are governed by and construed in accordance with the laws of the Republic of Indonesia. Any dispute arising out of these Terms shall first be resolved amicably in good faith within 30 calendar days. If unresolved, disputes shall be submitted to the competent courts of South Jakarta, Republic of Indonesia.'}
            </p>
          </section>

          {/* 10. Operator / Business Details & Contact */}
          <section className="space-y-3 border-t border-[#ececec] pt-8">
            <h2 className="text-[22px] font-[450] tracking-[-0.01em] text-[#17191c]">
              {isId
                ? '10. Detail Penyelenggara & Kontak'
                : '10. Operator / Business Details & Contact'}
            </h2>
            <Card variant="neutral" padding="md">
              <dl className="grid grid-cols-1 gap-3 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Penyelenggara' : 'Operator'}
                  </dt>
                  <dd className="mt-0.5 font-[480] text-[#17191c]">
                    Tagihin™ — Winston Juliand
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Email Kontak' : 'Contact Email'}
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
                    {isId ? 'Yurisdiksi' : 'Jurisdiction'}
                  </dt>
                  <dd className="mt-0.5 text-[#17191c]">Jakarta, Indonesia</dd>
                </div>
                <div>
                  <dt className="text-[#6b6f7a]">
                    {isId ? 'Status' : 'Classification'}
                  </dt>
                  <dd className="mt-0.5 text-[#17191c]">
                    {isId
                      ? 'Perangkat lunak penagihan independen'
                      : 'Independent invoicing software tool'}
                  </dd>
                </div>
              </dl>
            </Card>
            <p className="pt-1 text-[14px] text-[#6b6f7a]">
              {isId ? 'Lihat juga: ' : 'See also: '}
              <Link
                href="/privacy"
                className="text-[#17191c] underline underline-offset-4 hover:text-[#6b6f7a]"
              >
                {isId ? 'Kebijakan Privasi (UU PDP)' : 'Privacy Policy (UU PDP)'}
              </Link>
            </p>
          </section>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
