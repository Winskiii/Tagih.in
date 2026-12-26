import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { calculateInvoiceTotals, getTodayJakarta, isInvoiceOverdue } from '@/lib/totals';
import type {
  BankAccount,
  Business,
  BusinessSnapshot,
  Client,
  ClientSnapshot,
  CurrencyCode,
  DiscountType,
  EmailLog,
  Invoice,
  InvoiceEvent,
  InvoiceItem,
  InvoiceStatus,
  InvoiceTax,
  Locale,
  Payment,
  PaymentEvent,
  PaymentLink,
  PaymentMethod,
  PaymentSource,
  Profile,
  TaxRate,
} from '@/lib/types';

export const DEMO_STORE_VERSION = 1;
export const DEMO_SAMPLE_PUBLIC_TOKEN = 'demo-inv-2026-0042';

export interface DemoDatabase {
  version: number;
  profile: Profile;
  business: Business;
  bank_accounts: BankAccount[];
  tax_rates: TaxRate[];
  clients: Client[];
  invoices: Invoice[];
  invoice_items: InvoiceItem[];
  invoice_taxes: InvoiceTax[];
  payments: Payment[];
  payment_links: PaymentLink[];
  payment_events: PaymentEvent[];
  invoice_events: InvoiceEvent[];
  email_logs: EmailLog[];
}

const STORE_FILE_PATH = path.join(process.cwd(), '.tagihin-demo-data.json');

// Global singleton cache so Next.js dev HMR & serverless fallback keep consistent state
const globalForDemo = globalThis as typeof globalThis & {
  __tagihinDemoDb?: DemoDatabase;
};

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function shiftMonthYmd(ymd: string, monthOffset: number, dayOfMonth = 10): string {
  const [y, m] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + monthOffset, dayOfMonth));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function ymdToIso(ymd: string, hourUtc = 3): string {
  return `${ymd}T${String(hourUtc).padStart(2, '0')}:00:00.000Z`;
}

function formatBusinessAddress(b: Business): string {
  return [b.address_line1, b.address_line2, b.city, b.province, b.postal_code]
    .filter(Boolean)
    .join(', ');
}

export function buildBusinessSnapshot(
  business: Business,
  bankAccount: BankAccount | null
): BusinessSnapshot {
  return {
    name: business.name,
    legal_name: business.legal_name,
    email: business.email,
    phone: business.phone,
    address: formatBusinessAddress(business) || null,
    npwp: business.npwp,
    logo_path: business.logo_path,
    bank: bankAccount
      ? {
          bank_name: bankAccount.bank_name,
          account_name: bankAccount.account_name,
          account_number: bankAccount.account_number,
        }
      : null,
  };
}

export function buildClientSnapshot(client: Client): ClientSnapshot {
  return {
    name: client.name,
    company: client.company,
    email: client.email,
    phone: client.phone,
    address: client.address,
    npwp: client.npwp,
  };
}

export function createInitialDemoData(): DemoDatabase {
  const today = getTodayJakarta();
  const createdBase = ymdToIso(shiftMonthYmd(today, -6, 1), 2);

  const profileId = '11111111-1111-4111-8111-111111111111';
  const businessId = '22222222-2222-4222-8222-222222222222';
  const bankBcaId = '33333333-3333-4333-8333-333333333301';
  const bankMandiriId = '33333333-3333-4333-8333-333333333302';
  const taxPpnId = '44444444-4444-4444-8444-444444444401';
  const taxPphId = '44444444-4444-4444-8444-444444444402';

  const profile: Profile = {
    id: profileId,
    email: 'winston@tagihin.id',
    full_name: 'Winston Juliand',
    avatar_url: null,
    locale: 'en',
    created_at: createdBase,
    updated_at: createdBase,
  };

  const business: Business = {
    id: businessId,
    owner_id: profileId,
    name: 'Winston Studio',
    legal_name: 'PT Winston Kreatif Nusantara',
    email: 'winston@tagihin.id',
    phone: '+62 812 8899 1122',
    address_line1: 'Jl. Kemang Raya No. 12',
    address_line2: 'Lantai 3, Kemang',
    city: 'Jakarta Selatan',
    province: 'DKI Jakarta',
    postal_code: '12730',
    country: 'ID',
    npwp: '01.234.567.8-901.000',
    logo_path: null,
    default_currency: 'IDR',
    payment_terms_days: 14,
    invoice_prefix: 'INV',
    next_invoice_seq: 45,
    default_notes:
      'Thank you for working with Winston Studio. Please include the invoice number in your transfer reference.',
    default_terms:
      'Payment due within 14 days via bank transfer, QRIS, or Virtual Account.',
    online_payments_enabled: true,
    onboarding_completed_at: createdBase,
    created_at: createdBase,
    updated_at: createdBase,
  };

  const bank_accounts: BankAccount[] = [
    {
      id: bankBcaId,
      business_id: businessId,
      bank_name: 'BCA',
      account_name: 'Winston Juliand',
      account_number: '1234567890',
      is_default: true,
      created_at: createdBase,
    },
    {
      id: bankMandiriId,
      business_id: businessId,
      bank_name: 'Bank Mandiri',
      account_name: 'Winston Juliand',
      account_number: '1400098765432',
      is_default: false,
      created_at: createdBase,
    },
  ];

  const tax_rates: TaxRate[] = [
    {
      id: taxPpnId,
      business_id: businessId,
      name: 'PPN 11%',
      rate: 11,
      is_withholding: false,
      is_default: true,
      archived_at: null,
      created_at: createdBase,
    },
    {
      id: taxPphId,
      business_id: businessId,
      name: 'PPh 23',
      rate: 2,
      is_withholding: true,
      is_default: false,
      archived_at: null,
      created_at: createdBase,
    },
  ];

  const clients: Client[] = [
    {
      id: '55555555-5555-4555-8555-555555555501',
      business_id: businessId,
      name: 'Budi Santoso',
      company: 'PT Acme Indonesia',
      email: 'budi@acme.co.id',
      cc_emails: ['finance@acme.co.id'],
      phone: '+62 21 5550 1001',
      address: 'Jl. Jenderal Sudirman Kav. 52-53, SCBD, Jakarta Selatan 12190',
      npwp: '02.345.678.9-012.000',
      currency: 'IDR',
      locale: 'id',
      notes: 'Requires PPN 11% and PPh 23 withholding on creative retainers.',
      archived_at: null,
      created_at: createdBase,
      updated_at: createdBase,
    },
    {
      id: '55555555-5555-4555-8555-555555555502',
      business_id: businessId,
      name: 'Sinta Wijaya',
      company: 'Kopi Senja Group',
      email: 'finance@kopisenja.id',
      cc_emails: [],
      phone: '+62 811 2233 4455',
      address: 'Jl. Senopati No. 48, Kebayoran Baru, Jakarta Selatan 12190',
      npwp: '03.456.789.0-023.000',
      currency: 'IDR',
      locale: 'id',
      notes: 'Fast payer via BCA Virtual Account. 50% DP on packaging projects.',
      archived_at: null,
      created_at: createdBase,
      updated_at: createdBase,
    },
    {
      id: '55555555-5555-4555-8555-555555555503',
      business_id: businessId,
      name: 'Nadia Kusuma',
      company: 'Studio Nala',
      email: 'nadia@studionala.co',
      cc_emails: [],
      phone: '+62 813 9988 7766',
      address: 'Jl. Cipete Raya No. 8, Cilandak, Jakarta Selatan 12410',
      npwp: null,
      currency: 'IDR',
      locale: 'en',
      notes: 'Boutique architecture & interiors studio.',
      archived_at: null,
      created_at: createdBase,
      updated_at: createdBase,
    },
    {
      id: '55555555-5555-4555-8555-555555555504',
      business_id: businessId,
      name: 'Daniel Tan',
      company: 'PT Nusantara Tech Indonesia',
      email: 'ap@nusantaratech.id',
      cc_emails: ['daniel@nusantaratech.id'],
      phone: '+62 21 5123 4567',
      address: 'Menara Karya Lt. 18, Jl. HR Rasuna Said, Jakarta Selatan 12950',
      npwp: null,
      currency: 'IDR',
      locale: 'en',
      notes: 'Billed in IDR via Xendit Virtual Account.',
      archived_at: null,
      created_at: createdBase,
      updated_at: createdBase,
    },
    {
      id: '55555555-5555-4555-8555-555555555505',
      business_id: businessId,
      name: 'Maya Chen',
      company: 'PT Lumina Digital Kreatif',
      email: 'billing@luminadigital.id',
      cc_emails: [],
      phone: '+62 815 5550 0194',
      address: 'Jl. Panglima Polim No. 88, Kebayoran Baru, Jakarta Selatan 12160',
      npwp: null,
      currency: 'IDR',
      locale: 'en',
      notes: 'Digital SaaS client, pays via Xendit QRIS or local card.',
      archived_at: null,
      created_at: createdBase,
      updated_at: createdBase,
    },
    {
      id: '55555555-5555-4555-8555-555555555506',
      business_id: businessId,
      name: 'Dimas Arya',
      company: 'Karsa Creative',
      email: 'dimas@karsacreative.id',
      cc_emails: [],
      phone: '+62 812 7700 8899',
      address: 'Jl. Dago Pakar Barat No. 19, Bandung 40198',
      npwp: '04.567.890.1-421.000',
      currency: 'IDR',
      locale: 'id',
      notes: 'Prefers reminders 3 days before due date.',
      archived_at: null,
      created_at: createdBase,
      updated_at: createdBase,
    },
  ];

  const clientById = new Map(clients.map((c) => [c.id, c]));
  const bankById = new Map(bank_accounts.map((b) => [b.id, b]));

  const invoices: Invoice[] = [];
  const invoice_items: InvoiceItem[] = [];
  const invoice_taxes: InvoiceTax[] = [];
  const payments: Payment[] = [];
  const payment_links: PaymentLink[] = [];
  const payment_events: PaymentEvent[] = [];
  const invoice_events: InvoiceEvent[] = [];
  const email_logs: EmailLog[] = [];

  interface SeedInvoiceSpec {
    id: string;
    number: string;
    public_token: string;
    client_id: string;
    status: InvoiceStatus;
    issue_date: string;
    due_date: string;
    currency: CurrencyCode;
    locale: Locale;
    discount_type?: DiscountType;
    discount_value?: number;
    bank_account_id: string;
    notes?: string | null;
    terms?: string | null;
    void_reason?: string | null;
    items: Array<{ description: string; quantity: number; unit: string | null; unit_price: number }>;
    taxes: Array<{ tax_rate_id: string; name: string; rate: number; is_withholding: boolean }>;
    payments?: Array<{
      id: string;
      amount: number;
      method: PaymentMethod;
      source: PaymentSource;
      paid_at: string;
      reference: string;
      notes?: string | null;
    }>;
    sent_at?: string | null;
    viewed_at?: string | null;
    voided_at?: string | null;
  }

  const ppnTax = { tax_rate_id: taxPpnId, name: 'PPN 11%', rate: 11, is_withholding: false };
  const pphTax = { tax_rate_id: taxPphId, name: 'PPh 23', rate: 2, is_withholding: true };

  // Compute safe date inside current month for "paid this month" figures
  const currentMonthStart = `${today.slice(0, 8)}01`;
  const thisMonthPay1 = today >= `${today.slice(0, 8)}06` ? addDaysToYmd(today, -4) : currentMonthStart;
  const thisMonthPay2 = today >= `${today.slice(0, 8)}04` ? addDaysToYmd(today, -2) : currentMonthStart;

  const specs: SeedInvoiceSpec[] = [
    // 1. Draft
    {
      id: '66666666-6666-4666-8666-666666660044',
      number: 'INV-2026-0044',
      public_token: 'demo-inv-2026-0044-draft-token',
      client_id: clients[2].id, // Studio Nala
      status: 'draft',
      issue_date: today,
      due_date: addDaysToYmd(today, 14),
      currency: 'IDR',
      locale: 'en',
      bank_account_id: bankBcaId,
      notes: 'Draft scope for Studio Nala portfolio website refresh.',
      terms: business.default_terms,
      items: [
        { description: 'Editorial website art direction', quantity: 1, unit: 'project', unit_price: 6500000 },
        { description: 'Interactive prototype & design handoff', quantity: 1, unit: 'sprint', unit_price: 2000000 },
      ],
      taxes: [ppnTax],
    },
    // 2. Viewed (IDR)
    {
      id: '66666666-6666-4666-8666-666666660043',
      number: 'INV-2026-0043',
      public_token: 'demo-inv-2026-0043-lumina',
      client_id: clients[4].id, // PT Lumina Digital Kreatif
      status: 'viewed',
      issue_date: addDaysToYmd(today, -4),
      due_date: addDaysToYmd(today, 10),
      currency: 'IDR',
      locale: 'en',
      bank_account_id: bankMandiriId,
      notes: 'Product design sprint for Lumina v2 onboarding experience.',
      terms: 'Payable online via Xendit (QRIS, VA, e-wallet) or bank transfer within 14 days.',
      items: [
        { description: 'Product design sprint (2 weeks)', quantity: 1, unit: 'sprint', unit_price: 18500000 },
        { description: 'Design system component audit', quantity: 6, unit: 'hour', unit_price: 750000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(today, -4), 4),
      viewed_at: ymdToIso(addDaysToYmd(today, -2), 9),
    },
    // 3. Signature sample invoice: INV-2026-0042 (Backend Schema §9 exact math: 14,715,000 IDR)
    {
      id: '66666666-6666-4666-8666-666666660042',
      number: 'INV-2026-0042',
      public_token: DEMO_SAMPLE_PUBLIC_TOKEN,
      client_id: clients[0].id, // PT Acme Indonesia
      status: 'sent',
      issue_date: addDaysToYmd(today, -3),
      due_date: addDaysToYmd(today, 11),
      currency: 'IDR',
      locale: 'en',
      discount_type: 'percent',
      discount_value: 10000, // 10%
      bank_account_id: bankBcaId,
      notes: 'Thank you for choosing Winston Studio for your brand identity refresh. Please reference INV-2026-0042 on payment.',
      terms: 'Payment due within 14 days via BCA transfer, QRIS, or Virtual Account.',
      items: [
        { description: 'Brand identity design', quantity: 1, unit: 'package', unit_price: 12000000 },
        { description: 'Social media kit', quantity: 2, unit: 'set', unit_price: 1500000 },
      ],
      taxes: [ppnTax, pphTax],
      sent_at: ymdToIso(addDaysToYmd(today, -3), 3),
    },
    // 4. Partially paid (IDR)
    {
      id: '66666666-6666-4666-8666-666666660041',
      number: 'INV-2026-0041',
      public_token: 'demo-inv-2026-0041-kopi',
      client_id: clients[1].id, // Kopi Senja Group
      status: 'partially_paid',
      issue_date: addDaysToYmd(today, -8),
      due_date: addDaysToYmd(today, 6),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'DP 50% diterima. Pelunasan setelah final artwork disetujui.',
      terms: 'Pembayaran dalam 14 hari melalui transfer BCA, QRIS, atau Virtual Account.',
      items: [
        { description: 'Desain kemasan 4 varian kopi musiman', quantity: 4, unit: 'sku', unit_price: 4500000 },
        { description: 'Artwork produksi & supervisi cetak', quantity: 1, unit: 'paket', unit_price: 2000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(today, -8), 3),
      viewed_at: ymdToIso(addDaysToYmd(today, -7), 5),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770041',
          amount: 11100000,
          method: 'bank_transfer',
          source: 'manual',
          paid_at: ymdToIso(shiftMonthYmd(today, -1, 26), 6),
          reference: 'BCA-DP-0041',
          notes: '50% down payment received',
        },
      ],
    },
    // 5. Overdue (IDR)
    {
      id: '66666666-6666-4666-8666-666666660040',
      number: 'INV-2026-0040',
      public_token: 'demo-inv-2026-0040-karsa',
      client_id: clients[5].id, // Karsa Creative
      status: 'viewed',
      issue_date: addDaysToYmd(today, -26),
      due_date: addDaysToYmd(today, -12),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Key visual kampanye akhir tahun beserta panduan digital.',
      terms: 'Jatuh tempo 14 hari sejak tanggal terbit.',
      items: [
        { description: 'Campaign key visuals & art direction', quantity: 1, unit: 'package', unit_price: 8500000 },
        { description: 'Digital adaptation & motion templates', quantity: 5, unit: 'format', unit_price: 500000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(today, -26), 4),
      viewed_at: ymdToIso(addDaysToYmd(today, -24), 7),
    },
    // 6. Overdue (IDR)
    {
      id: '66666666-6666-4666-8666-666666660039',
      number: 'INV-2026-0039',
      public_token: 'demo-inv-2026-0039-nusantara',
      client_id: clients[3].id, // PT Nusantara Tech Indonesia
      status: 'sent',
      issue_date: addDaysToYmd(today, -20),
      due_date: addDaysToYmd(today, -6),
      currency: 'IDR',
      locale: 'en',
      bank_account_id: bankMandiriId,
      notes: 'Milestone 2 delivery for Nusantara mobile wallet UI.',
      terms: 'Payment due within 14 days via Xendit QRIS, Virtual Account, or bank transfer.',
      items: [
        { description: 'Mobile wallet UI architecture (Milestone 2)', quantity: 1, unit: 'milestone', unit_price: 16500000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(today, -20), 4),
    },
    // 7. Void
    {
      id: '66666666-6666-4666-8666-666666660038',
      number: 'INV-2026-0038',
      public_token: 'demo-inv-2026-0038-void',
      client_id: clients[0].id, // PT Acme Indonesia
      status: 'void',
      issue_date: addDaysToYmd(today, -22),
      due_date: addDaysToYmd(today, -8),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Initial discovery scope.',
      terms: business.default_terms,
      void_reason: 'Superseded by INV-2026-0042 with consolidated brand identity scope.',
      items: [
        { description: 'Initial brand discovery workshop', quantity: 1, unit: 'session', unit_price: 5000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(today, -22), 3),
      voided_at: ymdToIso(addDaysToYmd(today, -19), 5),
    },
    // 8. Paid THIS month (#1) — Rp 31.080.000
    {
      id: '66666666-6666-4666-8666-666666660037',
      number: 'INV-2026-0037',
      public_token: 'demo-inv-2026-0037-paid',
      client_id: clients[1].id, // Kopi Senja Group
      status: 'paid',
      issue_date: addDaysToYmd(thisMonthPay1, -6),
      due_date: addDaysToYmd(thisMonthPay1, 8),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Terima kasih atas kepercayaan Kopi Senja Group.',
      terms: business.default_terms,
      items: [
        { description: 'Retail flagship visual system & signage', quantity: 1, unit: 'project', unit_price: 22000000 },
        { description: 'Menu board & packaging stationery suite', quantity: 1, unit: 'set', unit_price: 6000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(thisMonthPay1, -6), 3),
      viewed_at: ymdToIso(addDaysToYmd(thisMonthPay1, -5), 4),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770037',
          amount: 31080000,
          method: 'virtual_account',
          source: 'xendit',
          paid_at: ymdToIso(thisMonthPay1, 6),
          reference: 'XND-VA-0037',
          notes: 'Paid automatically via Xendit BCA Virtual Account',
        },
      ],
    },
    // 9. Paid THIS month (#2) — Rp 17.094.000 (Combined this month IDR = Rp 48.174.000 ≈ Rp 48,2 jt!)
    {
      id: '66666666-6666-4666-8666-666666660036',
      number: 'INV-2026-0036',
      public_token: 'demo-inv-2026-0036-paid',
      client_id: clients[2].id, // Studio Nala
      status: 'paid',
      issue_date: addDaysToYmd(thisMonthPay2, -5),
      due_date: addDaysToYmd(thisMonthPay2, 9),
      currency: 'IDR',
      locale: 'en',
      bank_account_id: bankBcaId,
      notes: 'Design system library and editorial photography templates.',
      terms: business.default_terms,
      items: [
        { description: 'Design system tokens & Figma component library', quantity: 1, unit: 'project', unit_price: 15400000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(addDaysToYmd(thisMonthPay2, -5), 3),
      viewed_at: ymdToIso(addDaysToYmd(thisMonthPay2, -4), 8),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770036',
          amount: 17094000,
          method: 'qris',
          source: 'xendit',
          paid_at: ymdToIso(thisMonthPay2, 8),
          reference: 'XND-QRIS-0036',
          notes: 'Settled via QRIS',
        },
      ],
    },
    // 10. Paid 1 month ago — Rp 29.748.000 (+ 11.1M partial = ~40.8M last month, +18% MoM!)
    {
      id: '66666666-6666-4666-8666-666666660035',
      number: 'INV-2026-0035',
      public_token: 'demo-inv-2026-0035-paid',
      client_id: clients[0].id, // PT Acme Indonesia
      status: 'paid',
      issue_date: shiftMonthYmd(today, -1, 5),
      due_date: shiftMonthYmd(today, -1, 19),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Redesign website korporat PT Acme Indonesia.',
      terms: business.default_terms,
      items: [
        { description: 'Corporate marketing website redesign', quantity: 1, unit: 'project', unit_price: 26800000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(shiftMonthYmd(today, -1, 5), 3),
      viewed_at: ymdToIso(shiftMonthYmd(today, -1, 6), 4),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770035',
          amount: 29748000,
          method: 'bank_transfer',
          source: 'manual',
          paid_at: ymdToIso(shiftMonthYmd(today, -1, 12), 7),
          reference: 'BCA-TR-0035',
        },
      ],
    },
    // 11. Paid 2 months ago — Rp 32.190.000
    {
      id: '66666666-6666-4666-8666-666666660034',
      number: 'INV-2026-0034',
      public_token: 'demo-inv-2026-0034-paid',
      client_id: clients[5].id, // Karsa Creative
      status: 'paid',
      issue_date: shiftMonthYmd(today, -2, 6),
      due_date: shiftMonthYmd(today, -2, 20),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Brand book & motion identity package.',
      terms: business.default_terms,
      items: [
        { description: 'Brand guidelines book & typography system', quantity: 1, unit: 'project', unit_price: 21000000 },
        { description: 'Motion logo & social reveal bumpers', quantity: 4, unit: 'asset', unit_price: 2000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(shiftMonthYmd(today, -2, 6), 3),
      viewed_at: ymdToIso(shiftMonthYmd(today, -2, 7), 3),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770034',
          amount: 32190000,
          method: 'bank_transfer',
          source: 'manual',
          paid_at: ymdToIso(shiftMonthYmd(today, -2, 14), 5),
          reference: 'BCA-TR-0034',
        },
      ],
    },
    // 12. Paid 3 months ago — Rp 34.410.000
    {
      id: '66666666-6666-4666-8666-666666660033',
      number: 'INV-2026-0033',
      public_token: 'demo-inv-2026-0033-paid',
      client_id: clients[1].id, // Kopi Senja Group
      status: 'paid',
      issue_date: shiftMonthYmd(today, -3, 8),
      due_date: shiftMonthYmd(today, -3, 22),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Collateral suite untuk 3 outlet baru.',
      terms: business.default_terms,
      items: [
        { description: 'Store signage & environmental graphics', quantity: 3, unit: 'outlet', unit_price: 9000000 },
        { description: 'Takeaway cup & sleeve artwork', quantity: 1, unit: 'set', unit_price: 4000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(shiftMonthYmd(today, -3, 8), 3),
      viewed_at: ymdToIso(shiftMonthYmd(today, -3, 8), 9),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770033',
          amount: 34410000,
          method: 'virtual_account',
          source: 'xendit',
          paid_at: ymdToIso(shiftMonthYmd(today, -3, 13), 4),
          reference: 'XND-VA-0033',
        },
      ],
    },
    // 13. Paid 4 months ago — Rp 26.640.000
    {
      id: '66666666-6666-4666-8666-666666660032',
      number: 'INV-2026-0032',
      public_token: 'demo-inv-2026-0032-paid',
      client_id: clients[0].id, // PT Acme Indonesia
      status: 'paid',
      issue_date: shiftMonthYmd(today, -4, 4),
      due_date: shiftMonthYmd(today, -4, 18),
      currency: 'IDR',
      locale: 'id',
      bank_account_id: bankBcaId,
      notes: 'Retainer kampanye digital kuartal lalu.',
      terms: business.default_terms,
      items: [
        { description: 'Digital campaign creative direction retainer', quantity: 2, unit: 'month', unit_price: 12000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(shiftMonthYmd(today, -4, 4), 3),
      viewed_at: ymdToIso(shiftMonthYmd(today, -4, 5), 5),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770032',
          amount: 26640000,
          method: 'bank_transfer',
          source: 'manual',
          paid_at: ymdToIso(shiftMonthYmd(today, -4, 11), 6),
          reference: 'BCA-TR-0032',
        },
      ],
    },
    // 14. Paid 5 months ago — Rp 23.310.000
    {
      id: '66666666-6666-4666-8666-666666660031',
      number: 'INV-2026-0031',
      public_token: 'demo-inv-2026-0031-paid',
      client_id: clients[2].id, // Studio Nala
      status: 'paid',
      issue_date: shiftMonthYmd(today, -5, 7),
      due_date: shiftMonthYmd(today, -5, 21),
      currency: 'IDR',
      locale: 'en',
      bank_account_id: bankBcaId,
      notes: 'Art direction retainer & print lookbook.',
      terms: business.default_terms,
      items: [
        { description: 'Art direction retainer', quantity: 1, unit: 'month', unit_price: 15000000 },
        { description: 'Print lookbook layout (36 pages)', quantity: 1, unit: 'book', unit_price: 6000000 },
      ],
      taxes: [ppnTax],
      sent_at: ymdToIso(shiftMonthYmd(today, -5, 7), 3),
      viewed_at: ymdToIso(shiftMonthYmd(today, -5, 8), 4),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770031',
          amount: 23310000,
          method: 'bank_transfer',
          source: 'manual',
          paid_at: ymdToIso(shiftMonthYmd(today, -5, 13), 5),
          reference: 'BCA-TR-0031',
        },
      ],
    },
    // 15. Paid IDR invoice (Nusantara Tech)
    {
      id: '66666666-6666-4666-8666-666666660030',
      number: 'INV-2026-0030',
      public_token: 'demo-inv-2026-0030-nusantara',
      client_id: clients[3].id, // PT Nusantara Tech Indonesia
      status: 'paid',
      issue_date: shiftMonthYmd(today, -1, 10),
      due_date: shiftMonthYmd(today, -1, 24),
      currency: 'IDR',
      locale: 'en',
      bank_account_id: bankMandiriId,
      notes: 'Milestone 1 UX architecture for Nusantara Tech.',
      terms: 'Payment via Xendit Virtual Account or QRIS.',
      items: [
        { description: 'Mobile wallet UX architecture (Milestone 1)', quantity: 1, unit: 'milestone', unit_price: 14000000 },
      ],
      taxes: [],
      sent_at: ymdToIso(shiftMonthYmd(today, -1, 10), 4),
      viewed_at: ymdToIso(shiftMonthYmd(today, -1, 10), 7),
      payments: [
        {
          id: '77777777-7777-4777-8777-777777770030',
          amount: 14000000,
          method: 'virtual_account',
          source: 'xendit',
          paid_at: ymdToIso(shiftMonthYmd(today, -1, 15), 9),
          reference: 'XND-VA-0030',
          notes: 'Paid via Xendit Virtual Account',
        },
      ],
    },
  ];

  for (const spec of specs) {
    const client = clientById.get(spec.client_id)!;
    const bank = bankById.get(spec.bank_account_id) ?? bank_accounts[0];
    const specPayments = spec.payments ?? [];
    const totalPaid = specPayments.reduce((sum, p) => sum + p.amount, 0);

    const calc = calculateInvoiceTotals({
      items: spec.items.map((it) => ({ quantity: it.quantity, unit_price: it.unit_price })),
      discount_type: spec.discount_type ?? 'none',
      discount_value: spec.discount_value ?? 0,
      taxes: spec.taxes.map((tx) => ({ rate: tx.rate, is_withholding: tx.is_withholding })),
      amount_paid: totalPaid,
    });

    const isSentOrBeyond = spec.status !== 'draft';
    const createdAt = ymdToIso(spec.issue_date, 2);
    const paidAt =
      spec.status === 'paid' && specPayments.length > 0
        ? specPayments[specPayments.length - 1].paid_at
        : null;

    const overdue = isInvoiceOverdue({ status: spec.status, due_date: spec.due_date });

    const invoice: Invoice = {
      id: spec.id,
      business_id: businessId,
      client_id: spec.client_id,
      number: spec.number,
      status: spec.status,
      is_overdue: overdue,
      issue_date: spec.issue_date,
      due_date: spec.due_date,
      currency: spec.currency,
      locale: spec.locale,
      discount_type: spec.discount_type ?? 'none',
      discount_value: spec.discount_value ?? 0,
      subtotal: calc.subtotal,
      discount_total: calc.discount_total,
      tax_total: calc.tax_total,
      total: calc.total,
      amount_paid: calc.amount_paid,
      amount_due: calc.amount_due,
      notes: spec.notes ?? null,
      terms: spec.terms ?? null,
      bank_account_id: spec.bank_account_id,
      public_token: spec.public_token,
      client_snapshot: isSentOrBeyond ? buildClientSnapshot(client) : null,
      business_snapshot: isSentOrBeyond ? buildBusinessSnapshot(business, bank) : null,
      sent_at: spec.sent_at ?? null,
      viewed_at: spec.viewed_at ?? null,
      paid_at: paidAt,
      voided_at: spec.voided_at ?? null,
      void_reason: spec.void_reason ?? null,
      last_reminded_at: null,
      pdf_path: null,
      pdf_generated_at: null,
      created_by: profileId,
      created_at: createdAt,
      updated_at: paidAt ?? spec.voided_at ?? spec.viewed_at ?? spec.sent_at ?? createdAt,
    };

    invoices.push(invoice);

    spec.items.forEach((it, idx) => {
      invoice_items.push({
        id: `${spec.id.slice(0, 32)}${String(idx + 1).padStart(4, '0')}`,
        invoice_id: spec.id,
        position: idx,
        description: it.description,
        quantity: it.quantity,
        unit: it.unit,
        unit_price: it.unit_price,
        amount: calc.item_amounts[idx],
      });
    });

    spec.taxes.forEach((tx, idx) => {
      invoice_taxes.push({
        id: `88888888-8888-4888-8888-${spec.number.slice(-4)}0000000${idx + 1}`,
        invoice_id: spec.id,
        tax_rate_id: tx.tax_rate_id,
        name: tx.name,
        rate: tx.rate,
        is_withholding: tx.is_withholding,
        amount: calc.tax_amounts[idx],
      });
    });

    // Activity timeline events
    invoice_events.push({
      id: `ev-${spec.number}-created`,
      business_id: businessId,
      invoice_id: spec.id,
      type: 'created',
      actor_id: profileId,
      metadata: { number: spec.number },
      created_at: createdAt,
    });

    if (spec.sent_at) {
      invoice_events.push({
        id: `ev-${spec.number}-sent`,
        business_id: businessId,
        invoice_id: spec.id,
        type: 'sent',
        actor_id: profileId,
        metadata: { to: client.email },
        created_at: spec.sent_at,
      });
    }

    if (spec.viewed_at) {
      invoice_events.push({
        id: `ev-${spec.number}-viewed`,
        business_id: businessId,
        invoice_id: spec.id,
        type: 'viewed',
        actor_id: null,
        metadata: {},
        created_at: spec.viewed_at,
      });
    }

    if (overdue) {
      invoice_events.push({
        id: `ev-${spec.number}-overdue`,
        business_id: businessId,
        invoice_id: spec.id,
        type: 'overdue',
        actor_id: null,
        metadata: { due_date: spec.due_date },
        created_at: ymdToIso(addDaysToYmd(spec.due_date, 1), 0),
      });
    }

    for (const p of specPayments) {
      payments.push({
        id: p.id,
        business_id: businessId,
        invoice_id: spec.id,
        payment_link_id: null,
        amount: p.amount,
        currency: spec.currency,
        method: p.method,
        source: p.source,
        paid_at: p.paid_at,
        reference: p.reference,
        notes: p.notes ?? null,
        provider_fee: p.source === 'manual' ? null : Math.round(p.amount * 0.007),
        created_by: p.source === 'manual' ? profileId : null,
        created_at: p.paid_at,
      });

      invoice_events.push({
        id: `ev-${spec.number}-pay-${p.id.slice(-4)}`,
        business_id: businessId,
        invoice_id: spec.id,
        type: 'payment_recorded',
        actor_id: p.source === 'manual' ? profileId : null,
        metadata: { payment_id: p.id, amount: p.amount, method: p.method, source: p.source },
        created_at: p.paid_at,
      });
    }

    if (paidAt) {
      invoice_events.push({
        id: `ev-${spec.number}-paid`,
        business_id: businessId,
        invoice_id: spec.id,
        type: 'paid',
        actor_id: null,
        metadata: { total: calc.total },
        created_at: paidAt,
      });
    }

    if (spec.voided_at) {
      invoice_events.push({
        id: `ev-${spec.number}-void`,
        business_id: businessId,
        invoice_id: spec.id,
        type: 'voided',
        actor_id: profileId,
        metadata: { reason: spec.void_reason ?? null },
        created_at: spec.voided_at,
      });
    }
  }

  return {
    version: DEMO_STORE_VERSION,
    profile,
    business,
    bank_accounts,
    tax_rates,
    clients,
    invoices,
    invoice_items,
    invoice_taxes,
    payments,
    payment_links,
    payment_events,
    invoice_events,
    email_logs,
  };
}

function tryPersistToFile(db: DemoDatabase): void {
  try {
    const tmpPath = `${STORE_FILE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_FILE_PATH);
  } catch {
    // Fallback to direct write, or stay in-memory on read-only serverless filesystems
    try {
      fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(db, null, 2), 'utf8');
    } catch {
      // Silently stay in-memory
    }
  }
}

export function readDemoStore(): DemoDatabase {
  if (globalForDemo.__tagihinDemoDb) {
    return globalForDemo.__tagihinDemoDb;
  }

  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const raw = fs.readFileSync(STORE_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (parsed && parsed.version === DEMO_STORE_VERSION && parsed.business && Array.isArray(parsed.invoices)) {
        globalForDemo.__tagihinDemoDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Corrupted or unreadable file -> fall back to fresh seed
  }

  const seeded = createInitialDemoData();
  globalForDemo.__tagihinDemoDb = seeded;
  tryPersistToFile(seeded);
  return seeded;
}

export function writeDemoStore(db: DemoDatabase): void {
  globalForDemo.__tagihinDemoDb = db;
  tryPersistToFile(db);
}

export function mutateDemoStore<T>(mutator: (db: DemoDatabase) => T): T {
  const db = readDemoStore();
  const result = mutator(db);
  writeDemoStore(db);
  return result;
}

export function resetDemoStore(): DemoDatabase {
  const seeded = createInitialDemoData();
  writeDemoStore(seeded);
  return seeded;
}
