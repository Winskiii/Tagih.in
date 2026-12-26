import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  createGuestInvoice,
  getGuestInvoiceByToken,
  hashCreatorIp,
} from '@/lib/data/guest-invoices';
import { renderInvoicePdfBuffer } from '@/lib/pdf/InvoicePdf';
import { isSafePublicToken } from '@/lib/security';
import { calculateInvoiceTotals } from '@/lib/totals';
import {
  guestClaimSchema,
  guestInvoiceSchema,
  guestInvoiceToInvoiceWithRelations,
  type GuestInvoiceRecord,
} from '@/lib/validation/guest-invoice';

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

function buildValidPayload() {
  return {
    number: 'INV-2026-0001',
    issue_date: '2026-12-10',
    due_date: '2026-12-24',
    currency: 'IDR' as const,
    locale: 'id' as const,
    discount_type: 'percent' as const,
    discount_value: 10000, // 10% (percent * 1000)
    notes: 'Terima kasih atas kerja samanya.\nSilakan konfirmasi setelah transfer.',
    terms: 'Pembayaran maksimal 14 hari kalender.',
    age_confirmed: true as const,
    business: {
      name: 'Studio Nusantara',
      legal_name: 'PT Studio Nusantara Kreatif',
      email: 'billing@studionusantara.id',
      phone: '+62 812-3456-7890',
      address: 'Jl. Kemang Raya No. 12\nJakarta Selatan 12730',
      npwp: '01.234.567.8-901.000',
      bank: {
        bank_name: 'BCA',
        account_name: 'PT Studio Nusantara Kreatif',
        account_number: '1234567890',
      },
    },
    client: {
      name: 'Budi Santoso',
      company: 'PT Acme Indonesia',
      email: 'budi@acme.co.id',
      phone: '+62 21-555-0100',
      address: 'Jl. Sudirman Kav. 52, Jakarta',
      npwp: '02.345.678.9-012.000',
    },
    items: [
      {
        description: 'Brand identity design',
        quantity: 1,
        unit: 'project',
        unit_price: 12000000,
      },
      {
        description: 'Social media kit',
        quantity: 2,
        unit: 'package',
        unit_price: 1500000,
      },
    ],
    taxes: [
      { name: 'PPN 11%', rate: 11, is_withholding: false },
      { name: 'PPh 23', rate: 2, is_withholding: true },
    ],
  };
}

describe('guestInvoiceSchema validation', () => {
  it('accepts a complete valid guest invoice payload', () => {
    const parsed = guestInvoiceSchema.safeParse(buildValidPayload());
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.number).toBe('INV-2026-0001');
    expect(parsed.data.age_confirmed).toBe(true);
    expect(parsed.data.business.bank?.bank_name).toBe('BCA');
    expect(parsed.data.items).toHaveLength(2);
    expect(parsed.data.taxes).toHaveLength(2);
  });

  it('normalizes blank optional fields and all-blank bank object to null', () => {
    const payload = buildValidPayload();
    const parsed = guestInvoiceSchema.safeParse({
      ...payload,
      notes: '   ',
      terms: '',
      business: {
        name: 'Solo Designer',
        legal_name: '',
        email: '',
        phone: '  ',
        address: '',
        npwp: '',
        bank: {
          bank_name: '',
          account_name: ' ',
          account_number: '',
        },
      },
      client: {
        name: 'Client Name',
        company: '',
        email: '',
        phone: '',
        address: '',
        npwp: '',
      },
      taxes: [],
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.notes).toBeNull();
    expect(parsed.data.terms).toBeNull();
    expect(parsed.data.business.email).toBeNull();
    expect(parsed.data.business.bank).toBeNull();
    expect(parsed.data.client.company).toBeNull();
    expect(parsed.data.client.email).toBeNull();
  });

  it('rejects age_confirmed: false or missing age_confirmed', () => {
    const withFalse = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      age_confirmed: false,
    });
    expect(withFalse.success).toBe(false);

    const payloadWithoutAge: Record<string, unknown> = { ...buildValidPayload() };
    delete payloadWithoutAge.age_confirmed;
    const withMissing = guestInvoiceSchema.safeParse(payloadWithoutAge);
    expect(withMissing.success).toBe(false);
  });

  it('rejects invalid dates and due_date earlier than issue_date', () => {
    const reversedDates = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      issue_date: '2026-12-24',
      due_date: '2026-12-10',
    });
    expect(reversedDates.success).toBe(false);

    const impossibleDate = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      issue_date: '2026-02-30',
      due_date: '2026-03-10',
    });
    expect(impossibleDate.success).toBe(false);

    const badFormat = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      issue_date: '10/12/2026',
    });
    expect(badFormat.success).toBe(false);
  });

  it('rejects invalid items, taxes, emails, and >100% percent discounts', () => {
    const emptyItems = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      items: [],
    });
    expect(emptyItems.success).toBe(false);

    const zeroQty = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      items: [{ description: 'Work', quantity: 0, unit_price: 1000 }],
    });
    expect(zeroQty.success).toBe(false);

    const hugeQty = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      items: [{ description: 'Work', quantity: 1_000_001, unit_price: 1000 }],
    });
    expect(hugeQty.success).toBe(false);

    const negativePrice = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      items: [{ description: 'Work', quantity: 1, unit_price: -500 }],
    });
    expect(negativePrice.success).toBe(false);

    const nonIntPrice = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      items: [{ description: 'Work', quantity: 1, unit_price: 100.5 }],
    });
    expect(nonIntPrice.success).toBe(false);

    const tooManyItems = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      items: Array.from({ length: 51 }, (_, i) => ({
        description: `Item ${i + 1}`,
        quantity: 1,
        unit_price: 1000,
      })),
    });
    expect(tooManyItems.success).toBe(false);

    const overHundredPercentDiscount = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      discount_type: 'percent',
      discount_value: 100001,
    });
    expect(overHundredPercentDiscount.success).toBe(false);

    const badTaxRate = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      taxes: [{ name: 'Bad Tax', rate: 105, is_withholding: false }],
    });
    expect(badTaxRate.success).toBe(false);

    const badEmail = guestInvoiceSchema.safeParse({
      ...buildValidPayload(),
      client: {
        ...buildValidPayload().client,
        email: 'not-an-email',
      },
    });
    expect(badEmail.success).toBe(false);
  });

  it('validates guestClaimSchema with both public_token and token aliases', () => {
    const byPublicToken = guestClaimSchema.safeParse({
      public_token: 'guest_abcDEF1234567890_-xyz',
    });
    expect(byPublicToken.success).toBe(true);

    const byToken = guestClaimSchema.safeParse({
      token: 'guest_abcDEF1234567890_-xyz',
    });
    expect(byToken.success).toBe(true);
    if (byToken.success) {
      expect(byToken.data.public_token).toBe('guest_abcDEF1234567890_-xyz');
    }

    expect(guestClaimSchema.safeParse({ public_token: '../evil' }).success).toBe(
      false
    );
  });
});

describe('calculateInvoiceTotals & guestInvoiceToInvoiceWithRelations', () => {
  it('computes authoritative totals and maps every guest invoice field cleanly', async () => {
    const payload = guestInvoiceSchema.parse(buildValidPayload());
    const totals = calculateInvoiceTotals({
      items: payload.items.map((it) => ({
        quantity: it.quantity,
        unit_price: it.unit_price,
      })),
      discount_type: payload.discount_type,
      discount_value: payload.discount_value,
      taxes: payload.taxes.map((tx) => ({
        rate: tx.rate,
        is_withholding: tx.is_withholding,
      })),
    });

    expect(totals.subtotal).toBe(15000000);
    expect(totals.discount_total).toBe(1500000);
    expect(totals.tax_total).toBe(1215000);
    expect(totals.total).toBe(14715000);

    const nowIso = '2026-12-10T03:00:00.000Z';
    const record: GuestInvoiceRecord = {
      id: '11111111-1111-4111-8111-111111111111',
      public_token: 'guest_AbCdEfGhIjKlMnOpQrStUvWxYz012345',
      number: payload.number,
      issue_date: payload.issue_date,
      due_date: payload.due_date,
      currency: payload.currency,
      locale: payload.locale,
      discount_type: payload.discount_type,
      discount_value: payload.discount_value,
      subtotal: totals.subtotal,
      discount_total: totals.discount_total,
      tax_total: totals.tax_total,
      total: totals.total,
      notes: payload.notes,
      terms: payload.terms,
      business_snapshot: {
        name: payload.business.name,
        legal_name: payload.business.legal_name,
        email: payload.business.email,
        phone: payload.business.phone,
        address: payload.business.address,
        npwp: payload.business.npwp,
        logo_path: null,
        bank: payload.business.bank,
      },
      client_snapshot: {
        name: payload.client.name,
        company: payload.client.company,
        email: payload.client.email,
        phone: payload.client.phone,
        address: payload.client.address,
        npwp: payload.client.npwp,
      },
      items: payload.items.map((it, idx) => ({
        id: `item-${idx}`,
        position: idx,
        description: it.description,
        quantity: it.quantity,
        unit: it.unit,
        unit_price: it.unit_price,
        amount: totals.item_amounts[idx],
      })),
      taxes: payload.taxes.map((tx, idx) => ({
        id: `tax-${idx}`,
        name: tx.name,
        rate: tx.rate,
        is_withholding: tx.is_withholding,
        amount: totals.tax_amounts[idx],
      })),
      age_confirmed: true,
      claimed_by_user_id: null,
      claimed_invoice_id: null,
      claimed_at: null,
      creator_ip_hash: hashCreatorIp('203.0.113.42'),
      created_at: nowIso,
      updated_at: nowIso,
    };

    const mapped = guestInvoiceToInvoiceWithRelations(record);

    expect(mapped.id).toBe(record.id);
    expect(mapped.public_token).toBe(record.public_token);
    expect(mapped.status).toBe('sent');
    expect(mapped.business.online_payments_enabled).toBe(false);
    expect(mapped.business.name).toBe('Studio Nusantara');
    expect(mapped.business_snapshot?.bank?.account_number).toBe('1234567890');
    expect(mapped.bank_account?.bank_name).toBe('BCA');
    expect(mapped.client.company).toBe('PT Acme Indonesia');
    expect(mapped.items).toHaveLength(2);
    expect(mapped.items[0]?.amount).toBe(12000000);
    expect(mapped.items[1]?.amount).toBe(3000000);
    expect(mapped.taxes).toHaveLength(2);
    expect(mapped.taxes[0]?.amount).toBe(1485000);
    expect(mapped.taxes[1]?.is_withholding).toBe(true);
    expect(mapped.taxes[1]?.amount).toBe(270000);
    expect(mapped.subtotal).toBe(15000000);
    expect(mapped.discount_total).toBe(1500000);
    expect(mapped.tax_total).toBe(1215000);
    expect(mapped.total).toBe(14715000);
    expect(mapped.amount_due).toBe(14715000);
    expect(mapped.amount_paid).toBe(0);

    // Ensure the mapped guest invoice renders cleanly into a valid A4 PDF buffer
    const pdfBuffer = await renderInvoicePdfBuffer(mapped);
    expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
    expect(pdfBuffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });

  it('persists to in-memory fallback when Supabase is unconfigured and hashes IP', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const parsed = guestInvoiceSchema.parse(buildValidPayload());
    const created = await createGuestInvoice(parsed, {
      creatorIp: '198.51.100.77',
    });

    expect(created.persisted).toBe('memory');
    expect(created.public_token.startsWith('guest_')).toBe(true);
    expect(isSafePublicToken(created.public_token)).toBe(true);
    expect(created.invoice.total).toBe(14715000);
    expect(created.invoice.business.online_payments_enabled).toBe(false);

    const fetched = await getGuestInvoiceByToken(created.public_token);
    expect(fetched).not.toBeNull();
    expect(fetched?.isGuest).toBe(true);
    expect(fetched?.claimedInvoiceId).toBeNull();
    expect(fetched?.invoice.id).toBe(created.id);
    expect(fetched?.invoice.total).toBe(14715000);

    const ipHash = hashCreatorIp('198.51.100.77');
    expect(ipHash).toMatch(/^[a-f0-9]{64}$/);
    expect(ipHash).not.toContain('198.51.100.77');
    expect(hashCreatorIp('')).toBeNull();
  });
});
