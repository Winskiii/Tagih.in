import Decimal from 'decimal.js-light';
import { roundHalfUp } from './money';
import type {
  DiscountType,
  DisplayInvoiceStatus,
  InvoiceStatus,
} from './types';

export interface LineItemInput {
  quantity: number | string;
  unit_price: number; // integer minor units
}

export interface TaxInput {
  rate: number | string; // percent e.g. 11, 2
  is_withholding: boolean;
}

export interface TotalsInput {
  items: LineItemInput[];
  discount_type?: DiscountType;
  /**
   * For `percent`: percentage × 1000 (e.g. 10% = 10000, 12.5% = 12500).
   * For `fixed`: integer minor units.
   * For `none`: ignored.
   */
  discount_value?: number;
  taxes?: TaxInput[];
  amount_paid?: number; // integer minor units
}

export interface TotalsResult {
  item_amounts: number[];
  subtotal: number;
  discount_total: number;
  taxable: number;
  tax_amounts: number[];
  tax_total: number;
  total: number;
  amount_paid: number;
  amount_due: number;
}

/**
 * Pure, deterministic invoice totals calculation shared by client preview
 * and server persistence (docs/02-TRD.md §4.2 & docs/05-Backend-Schema.md §9).
 */
export function calculateInvoiceTotals(input: TotalsInput): TotalsResult {
  const item_amounts = input.items.map((item) => {
    const qty = new Decimal(item.quantity);
    const price = new Decimal(item.unit_price);
    return Math.max(0, roundHalfUp(qty.mul(price)));
  });

  const subtotal = item_amounts.reduce((sum, amt) => sum + amt, 0);

  const discountType: DiscountType = input.discount_type ?? 'none';
  const rawDiscountValue = Math.max(0, input.discount_value ?? 0);

  let discount_total = 0;
  if (discountType === 'percent') {
    // discount_value is stored as percent × 1000 (10% = 10000 => divide by 100000)
    const computed = roundHalfUp(
      new Decimal(subtotal).mul(rawDiscountValue).div(100000),
    );
    discount_total = Math.min(Math.max(0, computed), subtotal);
  } else if (discountType === 'fixed') {
    discount_total = Math.min(roundHalfUp(rawDiscountValue), subtotal);
  }

  const taxable = Math.max(0, subtotal - discount_total);

  const taxes = input.taxes ?? [];
  const tax_amounts: number[] = [];
  let additiveTotal = 0;
  let withholdingTotal = 0;

  for (const tax of taxes) {
    const rate = new Decimal(tax.rate);
    const amount = Math.max(
      0,
      roundHalfUp(new Decimal(taxable).mul(rate).div(100)),
    );
    tax_amounts.push(amount);
    if (tax.is_withholding) {
      withholdingTotal += amount;
    } else {
      additiveTotal += amount;
    }
  }

  const tax_total = additiveTotal - withholdingTotal;
  const total = Math.max(0, taxable + tax_total);
  const amount_paid = Math.max(0, roundHalfUp(input.amount_paid ?? 0));
  const amount_due = Math.max(0, total - amount_paid);

  return {
    item_amounts,
    subtotal,
    discount_total,
    taxable,
    tax_amounts,
    tax_total,
    total,
    amount_paid,
    amount_due,
  };
}

const OVERDUE_ELIGIBLE_STATUSES: ReadonlySet<InvoiceStatus> = new Set([
  'sent',
  'viewed',
  'partially_paid',
]);

/**
 * Returns the calendar date (YYYY-MM-DD) in Asia/Jakarta (WIB, UTC+7).
 */
export function getTodayJakarta(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Overdue is a derived state: true when due_date < today(Asia/Jakarta)
 * and status is one of sent, viewed, or partially_paid.
 */
export function isInvoiceOverdue(
  invoice: { status: InvoiceStatus; due_date: string },
  now: Date = new Date(),
): boolean {
  if (!OVERDUE_ELIGIBLE_STATUSES.has(invoice.status)) {
    return false;
  }
  const dueDate = invoice.due_date.slice(0, 10);
  const today = getTodayJakarta(now);
  return dueDate < today;
}

/**
 * Returns the badge/UI display status, promoting open overdue invoices to 'overdue'.
 */
export function getDisplayStatus(
  invoice: { status: InvoiceStatus; due_date: string; is_overdue?: boolean },
  now?: Date,
): DisplayInvoiceStatus {
  if (!OVERDUE_ELIGIBLE_STATUSES.has(invoice.status)) {
    return invoice.status;
  }
  if (now !== undefined) {
    return isInvoiceOverdue(invoice, now) ? 'overdue' : invoice.status;
  }
  if (invoice.is_overdue || isInvoiceOverdue(invoice)) {
    return 'overdue';
  }
  return invoice.status;
}
