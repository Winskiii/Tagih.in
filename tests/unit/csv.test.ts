import { describe, expect, it } from 'vitest';
import {
  buildInvoicesCsv,
  escapeCsvCell,
  INVOICE_CSV_HEADERS,
} from '@/lib/csv';
import type { InvoiceWithRelations } from '@/lib/types';

function makeInvoice(
  overrides: Partial<InvoiceWithRelations> = {},
): InvoiceWithRelations {
  const base: InvoiceWithRelations = {
    id: 'inv-1',
    business_id: 'biz-1',
    client_id: 'cli-1',
    number: 'INV-2026-0042',
    status: 'sent',
    is_overdue: false,
    issue_date: '2026-12-07',
    due_date: '2099-12-21',
    currency: 'IDR',
    locale: 'id',
    discount_type: 'none',
    discount_value: 0,
    subtotal: 13500000,
    discount_total: 0,
    tax_total: 1215000,
    total: 14715000,
    amount_paid: 0,
    amount_due: 14715000,
    notes: null,
    terms: null,
    bank_account_id: null,
    public_token: 'demo-inv-2026-0042',
    client_snapshot: null,
    business_snapshot: null,
    sent_at: '2026-12-07T08:00:00Z',
    viewed_at: null,
    paid_at: null,
    voided_at: null,
    void_reason: null,
    last_reminded_at: null,
    pdf_path: null,
    pdf_generated_at: null,
    created_by: null,
    created_at: '2026-12-07T08:00:00Z',
    updated_at: '2026-12-07T08:00:00Z',
    client: {
      id: 'cli-1',
      business_id: 'biz-1',
      name: 'Nadia Kusuma',
      company: 'PT Kopi Nusantara',
      email: 'finance@kopinusantara.id',
      cc_emails: [],
      phone: '0812-3456-7890',
      address: 'Jakarta Selatan',
      npwp: '01.234.567.8-012.000',
      currency: 'IDR',
      locale: 'id',
      notes: null,
      archived_at: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
    business: {
      id: 'biz-1',
      owner_id: 'user-1',
      name: 'Winston Studio',
      legal_name: 'PT Winston Kreatif Nusantara',
      email: 'winston@tagihin.id',
      phone: '+62 811 2233 4455',
      address_line1: 'Jl. Kemang Raya No. 12',
      address_line2: null,
      city: 'Jakarta Selatan',
      province: 'DKI Jakarta',
      postal_code: '12730',
      country: 'ID',
      npwp: '09.876.543.2-012.000',
      logo_path: null,
      default_currency: 'IDR',
      payment_terms_days: 14,
      invoice_prefix: 'INV',
      next_invoice_seq: 43,
      default_notes: null,
      default_terms: null,
      online_payments_enabled: true,
      onboarding_completed_at: '2026-01-01T00:00:00Z',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
    bank_account: null,
    items: [],
    taxes: [
      {
        id: 'tax-1',
        invoice_id: 'inv-1',
        tax_rate_id: 'tr-ppn',
        name: 'PPN 11%',
        rate: 11,
        is_withholding: false,
        amount: 1485000,
      },
      {
        id: 'tax-2',
        invoice_id: 'inv-1',
        tax_rate_id: 'tr-pph23',
        name: 'PPh 23 2%',
        rate: 2,
        is_withholding: true,
        amount: 270000,
      },
    ],
    payments: [],
    payment_links: [],
    events: [],
  };

  return {
    ...base,
    ...overrides,
    client: overrides.client ? { ...base.client, ...overrides.client } : base.client,
    business: overrides.business
      ? { ...base.business, ...overrides.business }
      : base.business,
  };
}

describe('lib/csv', () => {
  describe('escapeCsvCell', () => {
    it('returns empty string for null and undefined', () => {
      expect(escapeCsvCell(null)).toBe('');
      expect(escapeCsvCell(undefined)).toBe('');
    });

    it('keeps plain strings unquoted', () => {
      expect(escapeCsvCell('PT Kopi Nusantara')).toBe('PT Kopi Nusantara');
      expect(escapeCsvCell('INV-2026-0042')).toBe('INV-2026-0042');
    });

    it('applies RFC 4180 quoting for commas, quotes, and newlines', () => {
      expect(escapeCsvCell('Jakarta, Indonesia')).toBe('"Jakarta, Indonesia"');
      expect(escapeCsvCell('Studio "Alpha"')).toBe('"Studio ""Alpha"""');
      expect(escapeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
      expect(escapeCsvCell('Line 1\r\nLine 2')).toBe('"Line 1\r\nLine 2"');
    });

    it('neutralizes CSV formula injection prefixes on string cells', () => {
      expect(escapeCsvCell('=SUM(A1:A10)')).toBe('"\'=SUM(A1:A10)"');
      expect(escapeCsvCell('+cmd|\' /C calc\'!A0')).toBe(
        '"\'+cmd|\' /C calc\'!A0"',
      );
      expect(escapeCsvCell('-2+3')).toBe('"\'-2+3"');
      expect(escapeCsvCell('@SUM(1+1)')).toBe('"\'@SUM(1+1)"');
      expect(escapeCsvCell('\t=1+1')).toBe('"\'\t=1+1"');
      expect(escapeCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    });

    it('keeps numeric values unprefixed, including negative numbers', () => {
      expect(escapeCsvCell(14715000)).toBe('14715000');
      expect(escapeCsvCell(19.99)).toBe('19.99');
      expect(escapeCsvCell(0)).toBe('0');
      expect(escapeCsvCell(-0)).toBe('0');
      expect(escapeCsvCell(-270000)).toBe('-270000');
      expect(escapeCsvCell(Number.NaN)).toBe('');
      expect(escapeCsvCell(Number.POSITIVE_INFINITY)).toBe('');
    });
  });

  describe('buildInvoicesCsv', () => {
    it('prepends UTF-8 BOM and outputs all 17 expected columns', () => {
      const csv = buildInvoicesCsv([]);

      expect(csv.startsWith('\uFEFF')).toBe(true);
      const headerLine = csv.slice(1);
      expect(headerLine).toBe(INVOICE_CSV_HEADERS.join(','));
      expect(INVOICE_CSV_HEADERS).toEqual([
        'Invoice Number',
        'Status',
        'Issue Date',
        'Due Date',
        'Client Name',
        'Company',
        'Client NPWP',
        'Currency',
        'Subtotal',
        'Discount',
        'PPN / Additive Tax',
        'PPh / Withholding Tax',
        'Tax Net',
        'Total',
        'Amount Paid',
        'Amount Due',
        'Paid At',
      ]);
    });

    it('splits PPN additive and PPh withholding taxes cleanly for IDR invoices', () => {
      const inv = makeInvoice();
      const csv = buildInvoicesCsv([inv]);
      const lines = csv.slice(1).split('\r\n');

      expect(lines).toHaveLength(2);
      const cols = lines[1].split(',');
      expect(cols).toEqual([
        'INV-2026-0042',
        'sent',
        '2026-12-07',
        '2099-12-21',
        'Nadia Kusuma',
        'PT Kopi Nusantara',
        '01.234.567.8-012.000',
        'IDR',
        '13500000',
        '0',
        '1485000',
        '270000',
        '1215000',
        '14715000',
        '0',
        '14715000',
        '',
      ]);
    });

    it('handles negative net tax (withholding-only) and USD 2-decimal major units', () => {
      const usdInvoice = makeInvoice({
        number: 'INV-2026-0043',
        status: 'paid',
        currency: 'USD',
        subtotal: 100000, // $1,000.00
        discount_total: 5000, // $50.00
        tax_total: -1900, // -$19.00 (2% withholding only)
        total: 93100, // $931.00
        amount_paid: 93100,
        amount_due: 0,
        paid_at: '2026-12-10T14:30:00Z',
        taxes: [
          {
            id: 'tax-w1',
            invoice_id: 'inv-2',
            tax_rate_id: null,
            name: 'Withholding 2%',
            rate: 2,
            is_withholding: true,
            amount: 1900,
          },
        ],
      });

      const csv = buildInvoicesCsv([usdInvoice]);
      const lines = csv.slice(1).split('\r\n');
      const cols = lines[1].split(',');

      expect(cols[1]).toBe('paid');
      expect(cols[7]).toBe('USD');
      expect(cols[8]).toBe('1000.00'); // Subtotal
      expect(cols[9]).toBe('50.00'); // Discount
      expect(cols[10]).toBe('0.00'); // PPN / Additive Tax
      expect(cols[11]).toBe('19.00'); // PPh / Withholding Tax
      expect(cols[12]).toBe('-19.00'); // Tax Net (unprefixed numeric)
      expect(cols[13]).toBe('931.00'); // Total
      expect(cols[14]).toBe('931.00'); // Amount Paid
      expect(cols[15]).toBe('0.00'); // Amount Due
      expect(cols[16]).toBe('2026-12-10'); // Paid At
    });

    it('neutralizes formula injection and escapes commas/quotes in client fields', () => {
      const hostileInvoice = makeInvoice({
        status: 'sent',
        is_overdue: true,
        due_date: '2024-01-10',
        client: {
          ...makeInvoice().client,
          name: '=HYPERLINK("https://evil.test","Click")',
          company: 'Acme, "Creative" Pte Ltd',
          npwp: null,
        },
      });

      const csv = buildInvoicesCsv([hostileInvoice]);
      const lines = csv.slice(1).split('\r\n');

      expect(lines[1]).toContain(',overdue,');
      expect(lines[1]).toContain(
        '"\'=HYPERLINK(""https://evil.test"",""Click"")"',
      );
      expect(lines[1]).toContain('"Acme, ""Creative"" Pte Ltd"');
    });
  });
});
