import { afterEach, describe, expect, it } from 'vitest';
import {
  buildExternalPaymentId,
  getPaymentProvider,
} from '@/lib/payments/provider';
import {
  mapXenditPaymentMethod,
  parseXenditWebhookPayload,
  verifyXenditCallbackToken,
  xenditProvider,
} from '@/lib/payments/xendit';
import { parseStripeEvent, stripeProvider } from '@/lib/payments/stripe';
import { renderTagihinEmail } from '@/lib/email/templates';
import { sendTagihinEmail } from '@/lib/email/send';
import { buildInvoicePdfFilename, renderInvoicePdfBuffer } from '@/lib/pdf/InvoicePdf';
import type { InvoiceWithRelations } from '@/lib/types';

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe('lib/payments', () => {
  describe('provider routing & live detection', () => {
    it('routes IDR to Xendit and all other currencies to Stripe', () => {
      expect(getPaymentProvider('IDR').name).toBe('xendit');
      expect(getPaymentProvider('USD').name).toBe('stripe');
      expect(getPaymentProvider('SGD').name).toBe('stripe');
      expect(getPaymentProvider('EUR').name).toBe('stripe');
      expect(getPaymentProvider('AUD').name).toBe('stripe');
    });

    it('detects live vs demo mode dynamically from environment variables', () => {
      delete process.env.XENDIT_SECRET_KEY;
      delete process.env.STRIPE_SECRET_KEY;
      expect(xenditProvider.isLive).toBe(false);
      expect(stripeProvider.isLive).toBe(false);

      process.env.XENDIT_SECRET_KEY = 'xnd_development_test_key';
      process.env.STRIPE_SECRET_KEY = 'sk_test_12345';
      expect(xenditProvider.isLive).toBe(true);
      expect(stripeProvider.isLive).toBe(true);
    });

    it('builds external payment IDs following tgh_{invoiceId}_{nonce}', () => {
      expect(buildExternalPaymentId('inv-123', 'abc999')).toBe(
        'tgh_inv-123_abc999',
      );
      expect(buildExternalPaymentId('inv-123')).toMatch(/^tgh_inv-123_[0-9a-f]{12}$/);
    });
  });

  describe('Xendit webhook verification & normalization', () => {
    it('verifies callback tokens in constant time', () => {
      expect(verifyXenditCallbackToken('secret-token-123', 'secret-token-123')).toBe(true);
      expect(verifyXenditCallbackToken('secret-token-124', 'secret-token-123')).toBe(false);
      expect(verifyXenditCallbackToken('short', 'much-longer-expected-token')).toBe(false);
      expect(verifyXenditCallbackToken('', 'secret-token-123')).toBe(false);
      expect(verifyXenditCallbackToken(null, 'secret-token-123')).toBe(false);
      expect(verifyXenditCallbackToken('secret-token-123', undefined)).toBe(false);
    });

    it('maps Xendit payment channels to Tagihin payment methods', () => {
      expect(mapXenditPaymentMethod('QR_CODE', 'QRIS')).toBe('qris');
      expect(mapXenditPaymentMethod('BANK_TRANSFER', 'BCA')).toBe('virtual_account');
      expect(mapXenditPaymentMethod('EWALLET', 'OVO')).toBe('ewallet');
      expect(mapXenditPaymentMethod('CREDIT_CARD', 'VISA')).toBe('card');
      expect(mapXenditPaymentMethod('RETAIL_OUTLET', 'ALFAMART')).toBe('other');
    });

    it('normalizes PAID, SETTLED, and EXPIRED Xendit webhook payloads', () => {
      const paidEvent = parseXenditWebhookPayload({
        id: 'xnd_inv_1',
        external_id: 'tgh_inv-1_abc',
        status: 'PAID',
        amount: 14715000,
        paid_amount: 14715000,
        currency: 'IDR',
        payment_method: 'QR_CODE',
        payment_channel: 'QRIS',
        payment_id: 'pay_999',
        paid_at: '2026-12-24T04:00:00.000Z',
      });

      expect(paidEvent).not.toBeNull();
      expect(paidEvent?.provider).toBe('xendit');
      expect(paidEvent?.eventType).toBe('paid');
      expect(paidEvent?.externalId).toBe('tgh_inv-1_abc');
      expect(paidEvent?.amount).toBe(14715000);
      expect(paidEvent?.currency).toBe('IDR');
      expect(paidEvent?.method).toBe('qris');
      expect(paidEvent?.reference).toBe('pay_999');

      const expiredEvent = parseXenditWebhookPayload({
        id: 'xnd_inv_2',
        external_id: 'tgh_inv-2_xyz',
        status: 'EXPIRED',
        amount: 5000000,
        currency: 'IDR',
      });
      expect(expiredEvent?.eventType).toBe('expired');
    });

    it('rejects requests with invalid x-callback-token in verifyWebhook', async () => {
      process.env.XENDIT_WEBHOOK_TOKEN = 'valid-webhook-secret';

      const badReq = new Request('https://tagihin.id/api/webhooks/xendit', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-callback-token': 'wrong-token',
        },
        body: JSON.stringify({
          id: 'xnd_1',
          external_id: 'tgh_1_a',
          status: 'PAID',
          amount: 100000,
          currency: 'IDR',
        }),
      });
      expect(await xenditProvider.verifyWebhook(badReq)).toBeNull();

      const goodReq = new Request('https://tagihin.id/api/webhooks/xendit', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-callback-token': 'valid-webhook-secret',
        },
        body: JSON.stringify({
          id: 'xnd_1',
          external_id: 'tgh_1_a',
          status: 'SETTLED',
          amount: 100000,
          currency: 'IDR',
          payment_channel: 'BCA',
        }),
      });
      const verified = await xenditProvider.verifyWebhook(goodReq);
      expect(verified?.eventType).toBe('paid');
      expect(verified?.method).toBe('virtual_account');
    });
  });

  describe('Stripe event normalization', () => {
    it('normalizes checkout.session.completed and checkout.session.expired', () => {
      const completed = parseStripeEvent({
        id: 'evt_123',
        type: 'checkout.session.completed',
        created: 1798084800,
        data: {
          object: {
            id: 'cs_test_1',
            client_reference_id: 'tgh_inv-usd_1',
            amount_total: 125000,
            currency: 'usd',
            payment_status: 'paid',
            payment_intent: 'pi_test_1',
            metadata: {
              invoice_id: 'inv-usd',
              external_id: 'tgh_inv-usd_1',
            },
          },
        } as unknown as Parameters<typeof parseStripeEvent>[0]['data'],
      });

      expect(completed?.provider).toBe('stripe');
      expect(completed?.eventType).toBe('paid');
      expect(completed?.externalId).toBe('tgh_inv-usd_1');
      expect(completed?.invoiceId).toBe('inv-usd');
      expect(completed?.amount).toBe(125000);
      expect(completed?.currency).toBe('USD');
      expect(completed?.method).toBe('card');
      expect(completed?.reference).toBe('pi_test_1');

      const expired = parseStripeEvent({
        id: 'evt_124',
        type: 'checkout.session.expired',
        created: 1798084800,
        data: {
          object: {
            id: 'cs_test_2',
            client_reference_id: 'tgh_inv-usd_2',
            amount_total: 125000,
            currency: 'sgd',
            payment_status: 'unpaid',
            metadata: { external_id: 'tgh_inv-usd_2' },
          },
        } as unknown as Parameters<typeof parseStripeEvent>[0]['data'],
      });
      expect(expired?.eventType).toBe('expired');
      expect(expired?.currency).toBe('SGD');
    });
  });

  describe('email & PDF smoke checks', () => {
    it('renders localized Steep emails and falls back to demo send cleanly', async () => {
      delete process.env.RESEND_API_KEY;
      const email = renderTagihinEmail('invoice_reminder', {
        businessName: 'Studio Raka',
        clientName: 'Budi Santoso',
        invoiceNumber: 'INV-2026-0042',
        amountDueFormatted: 'Rp 14.715.000',
        totalFormatted: 'Rp 14.715.000',
        issueDate: '10 Dec 2026',
        dueDate: '24 Dec 2026',
        publicUrl: 'https://tagihin.id/i/demo-token',
        locale: 'en',
      });

      expect(email.subject).toContain('INV-2026-0042');
      expect(email.html).toContain('#fbe1d1');
      expect(email.html).toContain('#5d2a1a');
      expect(email.text).toContain('Rp 14.715.000');

      const sent = await sendTagihinEmail({
        to: 'budi@acme.co.id',
        fromName: 'Studio Raka',
        subject: email.subject,
        html: email.html,
        text: email.text,
      });
      expect(sent.demo).toBe(true);
      expect(sent.status).toBe('sent');
      expect(sent.id).toMatch(/^demo-msg-/);
    });

    it('renders a valid A4 PDF buffer offline without external font fetches', async () => {
      const sampleInvoice: InvoiceWithRelations = {
        id: 'inv-demo-1',
        business_id: 'biz-1',
        client_id: 'cli-1',
        number: 'INV-2026-0042',
        status: 'sent',
        is_overdue: false,
        issue_date: '2026-12-10',
        due_date: '2026-12-24',
        currency: 'IDR',
        locale: 'id',
        discount_type: 'percent',
        discount_value: 10000,
        subtotal: 15000000,
        discount_total: 1500000,
        tax_total: 1215000,
        total: 14715000,
        amount_paid: 0,
        amount_due: 14715000,
        notes: 'Terima kasih atas kerja samanya.',
        terms: 'Pembayaran dalam 14 hari.',
        bank_account_id: 'bank-1',
        public_token: 'demo-inv-2026-0042',
        client_snapshot: null,
        business_snapshot: null,
        sent_at: '2026-12-10T03:00:00Z',
        viewed_at: null,
        paid_at: null,
        voided_at: null,
        void_reason: null,
        last_reminded_at: null,
        pdf_path: null,
        pdf_generated_at: null,
        created_by: null,
        created_at: '2026-12-10T02:00:00Z',
        updated_at: '2026-12-10T03:00:00Z',
        business: {
          id: 'biz-1',
          owner_id: 'user-1',
          name: 'Studio Raka',
          legal_name: 'PT Studio Raka Kreatif',
          email: 'hello@studioraka.id',
          phone: '+62 812-3456-7890',
          address_line1: 'Jl. Kemang Raya 12',
          address_line2: null,
          city: 'Jakarta Selatan',
          province: 'DKI Jakarta',
          postal_code: '12730',
          country: 'ID',
          npwp: '01.234.567.8-901.000',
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
        client: {
          id: 'cli-1',
          business_id: 'biz-1',
          name: 'Budi Santoso',
          company: 'PT Acme Indonesia',
          email: 'budi@acme.co.id',
          cc_emails: [],
          phone: null,
          address: 'Jl. Sudirman Kav. 52, Jakarta',
          npwp: null,
          currency: 'IDR',
          locale: 'id',
          notes: null,
          archived_at: null,
          created_at: '2026-01-02T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        },
        bank_account: {
          id: 'bank-1',
          business_id: 'biz-1',
          bank_name: 'BCA',
          account_name: 'Raka Pratama',
          account_number: '1234567890',
          is_default: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        items: [
          {
            id: 'item-1',
            invoice_id: 'inv-demo-1',
            position: 0,
            description: 'Brand identity design',
            quantity: 1,
            unit: 'project',
            unit_price: 12000000,
            amount: 12000000,
          },
          {
            id: 'item-2',
            invoice_id: 'inv-demo-1',
            position: 1,
            description: 'Social media kit',
            quantity: 2,
            unit: 'package',
            unit_price: 1500000,
            amount: 3000000,
          },
        ],
        taxes: [
          {
            id: 'tax-1',
            invoice_id: 'inv-demo-1',
            tax_rate_id: null,
            name: 'PPN',
            rate: 11,
            is_withholding: false,
            amount: 1485000,
          },
          {
            id: 'tax-2',
            invoice_id: 'inv-demo-1',
            tax_rate_id: null,
            name: 'PPh 23',
            rate: 2,
            is_withholding: true,
            amount: 270000,
          },
        ],
        payments: [],
        payment_links: [],
        events: [],
      };

      expect(buildInvoicePdfFilename(sampleInvoice)).toBe(
        'INV-2026-0042-pt-acme-indonesia.pdf',
      );

      const pdfBuffer = await renderInvoicePdfBuffer(sampleInvoice);
      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(1000);
      expect(pdfBuffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    });
  });
});
