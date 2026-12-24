import { fromMinorUnits, getCurrencyExponent } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import type { CurrencyCode, InvoiceWithRelations } from '@/lib/types';

const UTF8_BOM = '\uFEFF';
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;
const CSV_QUOTE_REQUIRED_PATTERN = /[",\r\n]/;

export const INVOICE_CSV_HEADERS = [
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
] as const;

/**
 * Escapes a single CSV cell according to RFC 4180 while neutralizing
 * spreadsheet formula injection (CWE-1236) on string cells.
 *
 * - Numeric columns passed as `number` stay unprefixed numbers.
 * - Strings starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed
 *   with `'` and quoted so Excel/Sheets never execute injected formulas.
 */
export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return '';
    }
    return Object.is(value, -0) ? '0' : String(value);
  }

  const isFormulaRisk = FORMULA_PREFIX_PATTERN.test(value);
  const sanitized = isFormulaRisk ? `'${value}` : value;

  if (isFormulaRisk || CSV_QUOTE_REQUIRED_PATTERN.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }

  return sanitized;
}

/**
 * Formats an integer minor-unit amount for CSV output using `fromMinorUnits`:
 * - IDR (exponent 0): exact integer string (e.g. `14715000`, `-270000`)
 * - USD/SGD/EUR/AUD (exponent 2): exact 2-decimal string (e.g. `1250.00`, `-20.00`)
 *
 * Output is strictly numeric (never a formula) so negative net tax values stay
 * numeric for Excel SUM/pivot operations.
 */
function formatCsvMajorAmount(minor: number, currency: CurrencyCode): string {
  const major = fromMinorUnits(minor, currency);
  const exp = getCurrencyExponent(currency);
  if (exp === 0) {
    return escapeCsvCell(major);
  }
  return major.toFixed(exp);
}

/**
 * Builds a monthly tax-ready CSV export (with UTF-8 BOM for clean Windows
 * Excel import) splitting additive taxes (PPN) and withholding taxes (PPh 23).
 */
export function buildInvoicesCsv(invoices: InvoiceWithRelations[]): string {
  const headerRow = INVOICE_CSV_HEADERS.map((col) => escapeCsvCell(col)).join(
    ',',
  );

  const dataRows = invoices.map((invoice) => {
    let additiveTaxMinor = 0;
    let withholdingTaxMinor = 0;

    for (const tax of invoice.taxes ?? []) {
      if (tax.is_withholding) {
        withholdingTaxMinor += tax.amount;
      } else {
        additiveTaxMinor += tax.amount;
      }
    }

    const clientName =
      invoice.client?.name ?? invoice.client_snapshot?.name ?? '';
    const clientCompany =
      invoice.client?.company ?? invoice.client_snapshot?.company ?? '';
    const clientNpwp =
      invoice.client?.npwp ?? invoice.client_snapshot?.npwp ?? '';
    const paidAt = invoice.paid_at ? invoice.paid_at.slice(0, 10) : '';

    const cells = [
      escapeCsvCell(invoice.number),
      escapeCsvCell(getDisplayStatus(invoice)),
      escapeCsvCell(invoice.issue_date),
      escapeCsvCell(invoice.due_date),
      escapeCsvCell(clientName),
      escapeCsvCell(clientCompany),
      escapeCsvCell(clientNpwp),
      escapeCsvCell(invoice.currency),
      formatCsvMajorAmount(invoice.subtotal, invoice.currency),
      formatCsvMajorAmount(invoice.discount_total, invoice.currency),
      formatCsvMajorAmount(additiveTaxMinor, invoice.currency),
      formatCsvMajorAmount(withholdingTaxMinor, invoice.currency),
      formatCsvMajorAmount(invoice.tax_total, invoice.currency),
      formatCsvMajorAmount(invoice.total, invoice.currency),
      formatCsvMajorAmount(invoice.amount_paid, invoice.currency),
      formatCsvMajorAmount(invoice.amount_due, invoice.currency),
      escapeCsvCell(paidAt),
    ];

    return cells.join(',');
  });

  return UTF8_BOM + [headerRow, ...dataRows].join('\r\n');
}
