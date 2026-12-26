import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppInvoiceMessage,
  buildWhatsAppInvoiceUrl,
  normalizeWhatsAppPhone,
} from '@/lib/whatsapp';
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
    taxes: [],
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

describe('lib/whatsapp', () => {
  describe('normalizeWhatsAppPhone', () => {
    it('normalizes Indonesian local numbers starting with 0 to 62', () => {
      expect(normalizeWhatsAppPhone('0812-3456-7890')).toBe('6281234567890');
      expect(normalizeWhatsAppPhone('(0812) 3456 7890')).toBe('6281234567890');
      expect(normalizeWhatsAppPhone('021-555-1234')).toBe('62215551234');
    });

    it('normalizes +62 and already-prefixed 62 numbers', () => {
      expect(normalizeWhatsAppPhone('+62 812 3456 7890')).toBe('6281234567890');
      expect(normalizeWhatsAppPhone('6281234567890')).toBe('6281234567890');
      expect(normalizeWhatsAppPhone('0062 812 3456 7890')).toBe('6281234567890');
    });

    it('preserves international country codes', () => {
      expect(normalizeWhatsAppPhone('+65 9123 4567')).toBe('6591234567');
      expect(normalizeWhatsAppPhone('+1 (415) 555-0199')).toBe('14155550199');
      expect(normalizeWhatsAppPhone('0065 9123 4567')).toBe('6591234567');
    });

    it('returns null for empty, non-numeric, or too-short values (< 8 digits)', () => {
      expect(normalizeWhatsAppPhone(null)).toBeNull();
      expect(normalizeWhatsAppPhone(undefined)).toBeNull();
      expect(normalizeWhatsAppPhone('')).toBeNull();
      expect(normalizeWhatsAppPhone('   ')).toBeNull();
      expect(normalizeWhatsAppPhone('---')).toBeNull();
      expect(normalizeWhatsAppPhone('1234567')).toBeNull();
      expect(normalizeWhatsAppPhone('+62 1234')).toBeNull();
    });
  });

  describe('buildWhatsAppInvoiceMessage', () => {
    const publicUrl = 'https://tagihin-wjs.vercel.app/i/demo-inv-2026-0042';

    it('builds a polite Indonesian invoice message with all key details', () => {
      const invoice = makeInvoice({ locale: 'id' });
      const msg = buildWhatsAppInvoiceMessage(invoice, publicUrl);

      expect(msg).toContain('Halo Nadia Kusuma');
      expect(msg).toContain('INV-2026-0042');
      expect(msg).toContain('Winston Studio');
      expect(msg).toContain('Rp 14.715.000');
      expect(msg).toContain('21 Des 2099');
      expect(msg).toContain(publicUrl);
      expect(msg).not.toContain('pengingat');
    });

    it('builds a polite English invoice message with formatted IDR amount', () => {
      const invoice = makeInvoice({
        locale: 'en',
        currency: 'IDR',
        total: 1250000,
        amount_due: 1250000,
        due_date: '2099-03-15',
      });
      const msg = buildWhatsAppInvoiceMessage(invoice, publicUrl);

      expect(msg).toContain('Hi Nadia Kusuma');
      expect(msg).toContain('INV-2026-0042');
      expect(msg).toContain('Winston Studio');
      expect(msg).toContain('Rp 1,250,000');
      expect(msg).toContain('15 Mar 2099');
      expect(msg).toContain(publicUrl);
      expect(msg).not.toContain('gentle reminder');
    });

    it('uses gentle reminder phrasing when opts.isReminder is true', () => {
      const idMsg = buildWhatsAppInvoiceMessage(
        makeInvoice({ locale: 'id' }),
        publicUrl,
        { isReminder: true },
      );
      expect(idMsg.toLowerCase()).toContain('pengingat ramah');

      const enMsg = buildWhatsAppInvoiceMessage(
        makeInvoice({ locale: 'en' }),
        publicUrl,
        { isReminder: true },
      );
      expect(enMsg.toLowerCase()).toContain('gentle reminder');
    });

    it('automatically uses reminder phrasing when invoice is overdue', () => {
      const overdueInvoice = makeInvoice({
        locale: 'en',
        status: 'sent',
        is_overdue: true,
        due_date: '2024-01-10',
      });
      const msg = buildWhatsAppInvoiceMessage(overdueInvoice, publicUrl);

      expect(msg.toLowerCase()).toContain('gentle reminder');
      expect(msg).toContain('10 Jan 2024');
    });

    it('uses thank-you receipt phrasing for paid invoices', () => {
      const paidInvoice = makeInvoice({
        locale: 'id',
        status: 'paid',
        amount_paid: 14715000,
        amount_due: 0,
      });
      const msg = buildWhatsAppInvoiceMessage(paidInvoice, publicUrl);

      expect(msg).toContain('telah kami terima');
      expect(msg).toContain('Rp 14.715.000');
      expect(msg).toContain(publicUrl);
    });
  });

  describe('buildWhatsAppInvoiceUrl', () => {
    const publicUrl = 'https://tagihin-wjs.vercel.app/i/demo-inv-2026-0042';

    it('includes normalized phone number and URL-encoded text when phone is valid', () => {
      const invoice = makeInvoice({
        client: {
          ...makeInvoice().client,
          phone: '0812-3456-7890',
        },
      });
      const url = buildWhatsAppInvoiceUrl(invoice, publicUrl);
      const parsed = new URL(url);

      expect(parsed.origin).toBe('https://wa.me');
      expect(parsed.pathname).toBe('/6281234567890');
      expect(parsed.searchParams.get('text')).toBe(
        buildWhatsAppInvoiceMessage(invoice, publicUrl),
      );
    });

    it('falls back to https://wa.me/?text=... when client has no valid phone', () => {
      const invoice = makeInvoice({
        client: {
          ...makeInvoice().client,
          phone: null,
        },
        client_snapshot: null,
      });
      const url = buildWhatsAppInvoiceUrl(invoice, publicUrl);

      expect(url.startsWith('https://wa.me/?text=')).toBe(true);
      const parsed = new URL(url);
      expect(parsed.searchParams.get('text')).toBe(
        buildWhatsAppInvoiceMessage(invoice, publicUrl),
      );
    });

    it('uses client_snapshot phone if client.phone is missing', () => {
      const invoice = makeInvoice({
        client: {
          ...makeInvoice().client,
          phone: null,
        },
        client_snapshot: {
          name: 'Nadia Kusuma',
          phone: '+65 9123 4567',
        },
      });
      const url = buildWhatsAppInvoiceUrl(invoice, publicUrl);

      expect(url.startsWith('https://wa.me/6591234567?text=')).toBe(true);
    });
  });
});
