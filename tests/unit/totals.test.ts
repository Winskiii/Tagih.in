import { describe, expect, it } from 'vitest';
import {
  calculateInvoiceTotals,
  getDisplayStatus,
  getTodayJakarta,
  isInvoiceOverdue,
} from '@/lib/totals';
import {
  invoiceInputSchema,
  onboardingSchema,
  recordPaymentSchema,
} from '@/lib/validation/schemas';

describe('lib/totals', () => {
  describe('calculateInvoiceTotals', () => {
    it('matches the Backend Schema §9 example exactly', () => {
      const result = calculateInvoiceTotals({
        items: [
          { quantity: 1, unit_price: 12000000 },
          { quantity: 2, unit_price: 1500000 },
        ],
        discount_type: 'percent',
        discount_value: 10000, // 10% (percent * 1000)
        taxes: [
          { rate: 11, is_withholding: false }, // PPN 11%
          { rate: 2, is_withholding: true }, // PPh 23 2%
        ],
      });

      expect(result.item_amounts).toEqual([12000000, 3000000]);
      expect(result.subtotal).toBe(15000000);
      expect(result.discount_total).toBe(1500000);
      expect(result.taxable).toBe(13500000);
      expect(result.tax_amounts).toEqual([1485000, 270000]);
      expect(result.tax_total).toBe(1215000);
      expect(result.total).toBe(14715000);
      expect(result.amount_paid).toBe(0);
      expect(result.amount_due).toBe(14715000);
    });

    it('handles fractional quantities with HALF_UP rounding', () => {
      const result = calculateInvoiceTotals({
        items: [
          { quantity: 1.5, unit_price: 333 }, // 499.5 -> 500
          { quantity: 2.333, unit_price: 1000 }, // 2333
        ],
      });

      expect(result.item_amounts).toEqual([500, 2333]);
      expect(result.subtotal).toBe(2833);
      expect(result.total).toBe(2833);
    });

    it('handles percent discount with fractional percent (12.5% = 12500)', () => {
      const result = calculateInvoiceTotals({
        items: [{ quantity: 1, unit_price: 100000 }], // USD $1,000.00 in cents
        discount_type: 'percent',
        discount_value: 12500, // 12.5%
      });

      expect(result.discount_total).toBe(12500);
      expect(result.taxable).toBe(87500);
      expect(result.total).toBe(87500);
    });

    it('caps fixed and percent discounts at subtotal', () => {
      const fixedCapped = calculateInvoiceTotals({
        items: [{ quantity: 1, unit_price: 50000 }],
        discount_type: 'fixed',
        discount_value: 80000,
      });
      expect(fixedCapped.discount_total).toBe(50000);
      expect(fixedCapped.taxable).toBe(0);
      expect(fixedCapped.total).toBe(0);

      const percentCapped = calculateInvoiceTotals({
        items: [{ quantity: 1, unit_price: 50000 }],
        discount_type: 'percent',
        discount_value: 150000, // > 100%
      });
      expect(percentCapped.discount_total).toBe(50000);
      expect(percentCapped.total).toBe(0);
    });

    it('computes USD minor units with additive tax and partial/over payments', () => {
      const result = calculateInvoiceTotals({
        items: [
          { quantity: 3, unit_price: 1999 }, // $59.97 -> 5997
          { quantity: 1, unit_price: 4003 }, // $40.03 -> 4003
        ],
        taxes: [{ rate: 8.25, is_withholding: false }], // 8.25% of 10000 = 825
        amount_paid: 5000,
      });

      expect(result.subtotal).toBe(10000);
      expect(result.tax_total).toBe(825);
      expect(result.total).toBe(10825);
      expect(result.amount_paid).toBe(5000);
      expect(result.amount_due).toBe(5825);

      const overpaid = calculateInvoiceTotals({
        items: [{ quantity: 1, unit_price: 10000 }],
        amount_paid: 15000,
      });
      expect(overpaid.amount_due).toBe(0);
    });

    it('floors total at 0 if withholding taxes exceed taxable amount', () => {
      const result = calculateInvoiceTotals({
        items: [{ quantity: 1, unit_price: 1000 }],
        taxes: [{ rate: 120, is_withholding: true }],
      });
      expect(result.tax_total).toBe(-1200);
      expect(result.total).toBe(0);
      expect(result.amount_due).toBe(0);
    });
  });

  describe('overdue and display status (Asia/Jakarta)', () => {
    it('respects Asia/Jakarta (UTC+7) midnight boundary', () => {
      // 2026-12-24T16:55:00Z is 2026-12-24 23:55 WIB
      const beforeWibMidnight = new Date('2026-12-24T16:55:00Z');
      // 2026-12-24T17:05:00Z is 2026-12-25 00:05 WIB
      const afterWibMidnight = new Date('2026-12-24T17:05:00Z');

      expect(getTodayJakarta(beforeWibMidnight)).toBe('2026-12-24');
      expect(getTodayJakarta(afterWibMidnight)).toBe('2026-12-25');

      const inv = { status: 'sent' as const, due_date: '2026-12-24' };
      expect(isInvoiceOverdue(inv, beforeWibMidnight)).toBe(false);
      expect(isInvoiceOverdue(inv, afterWibMidnight)).toBe(true);
      expect(getDisplayStatus(inv, beforeWibMidnight)).toBe('sent');
      expect(getDisplayStatus(inv, afterWibMidnight)).toBe('overdue');
    });

    it('only marks sent, viewed, and partially_paid invoices as overdue', () => {
      const now = new Date('2026-12-25T10:00:00Z');
      const pastDue = '2026-12-01';

      expect(isInvoiceOverdue({ status: 'draft', due_date: pastDue }, now)).toBe(false);
      expect(isInvoiceOverdue({ status: 'paid', due_date: pastDue }, now)).toBe(false);
      expect(isInvoiceOverdue({ status: 'void', due_date: pastDue }, now)).toBe(false);

      expect(isInvoiceOverdue({ status: 'sent', due_date: pastDue }, now)).toBe(true);
      expect(isInvoiceOverdue({ status: 'viewed', due_date: pastDue }, now)).toBe(true);
      expect(isInvoiceOverdue({ status: 'partially_paid', due_date: pastDue }, now)).toBe(true);

      expect(getDisplayStatus({ status: 'paid', due_date: pastDue, is_overdue: true })).toBe('paid');
      expect(getDisplayStatus({ status: 'void', due_date: pastDue, is_overdue: true })).toBe('void');
      expect(getDisplayStatus({ status: 'draft', due_date: pastDue, is_overdue: true })).toBe('draft');
      expect(getDisplayStatus({ status: 'viewed', due_date: pastDue }, now)).toBe('overdue');
      expect(getDisplayStatus({ status: 'partially_paid', due_date: '2027-01-01' }, now)).toBe('partially_paid');
    });
  });

  describe('validation schemas', () => {
    it('validates invoice input and rejects due_date < issue_date or >100% discount', () => {
      const valid = invoiceInputSchema.safeParse({
        client_id: 'client-1',
        issue_date: '2026-12-10',
        due_date: '2026-12-24',
        currency: 'IDR',
        locale: 'id',
        discount_type: 'percent',
        discount_value: 10000,
        items: [{ description: 'Brand design', quantity: 1, unit_price: 12000000 }],
        taxes: [{ name: 'PPN 11%', rate: 11, is_withholding: false }],
      });
      expect(valid.success).toBe(true);

      const badDate = invoiceInputSchema.safeParse({
        client_id: 'client-1',
        issue_date: '2026-12-24',
        due_date: '2026-12-10',
        currency: 'IDR',
        items: [{ description: 'Item', quantity: 1, unit_price: 1000 }],
      });
      expect(badDate.success).toBe(false);

      const badDiscount = invoiceInputSchema.safeParse({
        client_id: 'client-1',
        issue_date: '2026-12-10',
        due_date: '2026-12-24',
        currency: 'IDR',
        discount_type: 'percent',
        discount_value: 100001,
        items: [{ description: 'Item', quantity: 1, unit_price: 1000 }],
      });
      expect(badDiscount.success).toBe(false);
    });

    it('validates onboarding and payment schemas', () => {
      expect(
        onboardingSchema.safeParse({
          name: 'Studio Raka',
          default_currency: 'IDR',
          invoice_prefix: 'inv',
          payment_terms_days: 14,
          npwp: '01.234.567.8-901.000',
        }).success,
      ).toBe(true);

      expect(
        recordPaymentSchema.safeParse({
          amount: 5000000,
          method: 'bank_transfer',
          reference: 'BCA-9988',
        }).success,
      ).toBe(true);

      expect(
        recordPaymentSchema.safeParse({
          amount: 0,
          method: 'cash',
        }).success,
      ).toBe(false);
    });
  });
});
