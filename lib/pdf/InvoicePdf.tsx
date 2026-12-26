import React from 'react';
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer';
import { registerStdFonts } from 'pdfkit';
import Courier from 'pdfkit/standard-fonts/Courier';
import Helvetica from 'pdfkit/standard-fonts/Helvetica';
import HelveticaBold from 'pdfkit/standard-fonts/HelveticaBold';
import HelveticaBoldOblique from 'pdfkit/standard-fonts/HelveticaBoldOblique';
import HelveticaOblique from 'pdfkit/standard-fonts/HelveticaOblique';
import TimesBold from 'pdfkit/standard-fonts/TimesBold';
import TimesBoldItalic from 'pdfkit/standard-fonts/TimesBoldItalic';
import TimesItalic from 'pdfkit/standard-fonts/TimesItalic';
import TimesRoman from 'pdfkit/standard-fonts/TimesRoman';
import { formatMoney } from '../money';

// Pre-register standard PDF fonts in memory so pdfkit never attempts disk lookup
// when bundled or traced in Vercel Serverless Functions.
const STD_FONTS = [
  Helvetica,
  HelveticaBold,
  HelveticaOblique,
  HelveticaBoldOblique,
  TimesRoman,
  TimesBold,
  TimesItalic,
  TimesBoldItalic,
  Courier,
];

registerStdFonts(...STD_FONTS);
import type {
  BusinessSnapshot,
  ClientSnapshot,
  InvoiceWithRelations,
  Locale,
} from '../types';

const COLORS = {
  ink: '#17191c',
  paper: '#ffffff',
  mist: '#f2f2f3',
  slate: '#777b86',
  ash: '#979799',
  smoke: '#a3a6af',
  hairline: '#ececec',
  peach: '#fbe1d1',
  sienna: '#5d2a1a',
  paidGreen: '#15803d',
  paidBg: '#f0fdf4',
} as const;

const styles = StyleSheet.create({
  page: {
    backgroundColor: COLORS.paper,
    color: COLORS.ink,
    fontFamily: 'Helvetica',
    fontSize: 10,
    paddingTop: 48,
    paddingBottom: 48,
    paddingHorizontal: 48,
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  businessCol: {
    maxWidth: '58%',
  },
  businessName: {
    fontFamily: 'Times-Roman',
    fontSize: 20,
    color: COLORS.ink,
    marginBottom: 4,
  },
  businessMeta: {
    fontSize: 9,
    lineHeight: 1.45,
    color: COLORS.slate,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  titleCol: {
    alignItems: 'flex-end',
  },
  invoiceTitle: {
    fontFamily: 'Times-Roman',
    fontSize: 32,
    color: COLORS.ink,
    lineHeight: 1.1,
  },
  invoiceNumber: {
    fontSize: 10,
    color: COLORS.ash,
    marginTop: 4,
  },
  stampWrap: {
    marginTop: 4,
    borderWidth: 1.5,
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 12,
    transform: 'rotate(-6deg)',
  },
  stampPaid: {
    borderColor: COLORS.paidGreen,
    backgroundColor: COLORS.paidBg,
  },
  stampVoid: {
    borderColor: COLORS.smoke,
  },
  stampTextPaid: {
    fontFamily: 'Times-Roman',
    fontSize: 17,
    color: COLORS.paidGreen,
    letterSpacing: 1,
  },
  stampTextVoid: {
    fontFamily: 'Times-Roman',
    fontSize: 18,
    color: COLORS.smoke,
    letterSpacing: 1,
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
    gap: 16,
  },
  billedToCol: {
    flex: 2,
  },
  datesCol: {
    flex: 1.3,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 12,
  },
  metaBlock: {
    minWidth: 74,
    marginBottom: 6,
  },
  metaLabel: {
    fontSize: 8.5,
    color: COLORS.ash,
    marginBottom: 3,
  },
  metaValue: {
    fontSize: 10,
    color: COLORS.ink,
    lineHeight: 1.4,
  },
  metaSubValue: {
    fontSize: 9,
    color: COLORS.slate,
    lineHeight: 1.4,
  },
  table: {
    marginBottom: 24,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
    paddingBottom: 8,
    marginBottom: 4,
  },
  tableHeaderCell: {
    fontSize: 8.5,
    color: COLORS.ash,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
    paddingVertical: 10,
    alignItems: 'flex-start',
  },
  colDesc: {
    flex: 4,
    paddingRight: 10,
  },
  colQty: {
    flex: 1.1,
    textAlign: 'right',
    paddingRight: 10,
  },
  colUnitPrice: {
    flex: 1.8,
    textAlign: 'right',
    paddingRight: 10,
  },
  colAmount: {
    flex: 1.9,
    textAlign: 'right',
  },
  itemDescription: {
    fontSize: 10,
    color: COLORS.ink,
    lineHeight: 1.35,
  },
  itemUnit: {
    fontSize: 8.5,
    color: COLORS.slate,
    marginTop: 2,
  },
  numericCell: {
    fontSize: 10,
    color: COLORS.ink,
  },
  totalsSection: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 28,
  },
  totalsBox: {
    width: 245,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  totalLabel: {
    fontSize: 9.5,
    color: COLORS.slate,
  },
  totalValue: {
    fontSize: 9.5,
    color: COLORS.ink,
  },
  totalDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    marginVertical: 6,
  },
  grandTotalLabel: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.ink,
  },
  grandTotalValue: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.ink,
  },
  amountDueCallout: {
    backgroundColor: COLORS.peach,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountDueLabel: {
    fontSize: 9.5,
    color: COLORS.sienna,
  },
  amountDueValue: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.sienna,
  },
  footerSection: {
    marginTop: 'auto',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  footerGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 24,
    marginBottom: 14,
  },
  footerCol: {
    flex: 1,
  },
  footerHeading: {
    fontSize: 8.5,
    color: COLORS.ash,
    marginBottom: 4,
  },
  footerText: {
    fontSize: 9,
    color: COLORS.slate,
    lineHeight: 1.45,
  },
  footerStrong: {
    fontSize: 9,
    color: COLORS.ink,
    lineHeight: 1.45,
  },
  payOnlineBar: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  payOnlineText: {
    fontSize: 8.5,
    color: COLORS.slate,
  },
  brandMark: {
    fontFamily: 'Times-Roman',
    fontSize: 9.5,
    color: COLORS.ash,
  },
});

const LABELS: Record<
  Locale,
  {
    invoice: string;
    billedTo: string;
    issueDate: string;
    dueDate: string;
    currency: string;
    description: string;
    qty: string;
    unitPrice: string;
    amount: string;
    subtotal: string;
    discount: string;
    total: string;
    amountPaid: string;
    amountDue: string;
    bankTransfer: string;
    bankName: string;
    accountName: string;
    accountNumber: string;
    notes: string;
    terms: string;
    payOnline: string;
    paidStamp: string;
    voidStamp: string;
    npwp: string;
  }
> = {
  en: {
    invoice: 'Invoice',
    billedTo: 'Billed to',
    issueDate: 'Issue date',
    dueDate: 'Due date',
    currency: 'Currency',
    description: 'Description',
    qty: 'Qty',
    unitPrice: 'Unit price',
    amount: 'Amount',
    subtotal: 'Subtotal',
    discount: 'Discount',
    total: 'Total',
    amountPaid: 'Amount paid',
    amountDue: 'Amount due',
    bankTransfer: 'Bank transfer details',
    bankName: 'Bank',
    accountName: 'Account name',
    accountNumber: 'Account number',
    notes: 'Notes',
    terms: 'Terms',
    payOnline: 'Pay online at',
    paidStamp: 'Paid',
    voidStamp: 'Void',
    npwp: 'NPWP',
  },
  id: {
    invoice: 'Invoice',
    billedTo: 'Ditagihkan kepada',
    issueDate: 'Tanggal terbit',
    dueDate: 'Jatuh tempo',
    currency: 'Mata uang',
    description: 'Deskripsi',
    qty: 'Jml',
    unitPrice: 'Harga satuan',
    amount: 'Jumlah',
    subtotal: 'Subtotal',
    discount: 'Diskon',
    total: 'Total',
    amountPaid: 'Sudah dibayar',
    amountDue: 'Sisa tagihan',
    bankTransfer: 'Detail transfer bank',
    bankName: 'Bank',
    accountName: 'Atas nama',
    accountNumber: 'No. rekening',
    notes: 'Catatan',
    terms: 'Syarat & ketentuan',
    payOnline: 'Bayar online di',
    paidStamp: 'Lunas',
    voidStamp: 'Batal',
    npwp: 'NPWP',
  },
};

function formatDisplayDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return isoDate;
  }
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatQuantity(qty: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(qty);
}

function formatPercent(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(value);
}

function resolveBusinessSnapshot(invoice: InvoiceWithRelations): BusinessSnapshot {
  if (invoice.business_snapshot) {
    return invoice.business_snapshot;
  }
  const b = invoice.business;
  const addressParts = [
    b.address_line1,
    b.address_line2,
    [b.city, b.province, b.postal_code].filter(Boolean).join(', '),
  ].filter(Boolean);

  return {
    name: b.name,
    legal_name: b.legal_name,
    email: b.email,
    phone: b.phone,
    address: addressParts.join('\n') || null,
    npwp: b.npwp,
    logo_path: b.logo_path,
    bank: invoice.bank_account
      ? {
          bank_name: invoice.bank_account.bank_name,
          account_name: invoice.bank_account.account_name,
          account_number: invoice.bank_account.account_number,
        }
      : null,
  };
}

function resolveClientSnapshot(invoice: InvoiceWithRelations): ClientSnapshot {
  if (invoice.client_snapshot) {
    return invoice.client_snapshot;
  }
  const c = invoice.client;
  return {
    name: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    address: c.address,
    npwp: c.npwp,
  };
}

export function buildInvoicePdfFilename(invoice: {
  number: string;
  client_snapshot?: ClientSnapshot | null;
  client?: { name?: string; company?: string | null };
}): string {
  const clientName =
    invoice.client_snapshot?.company ||
    invoice.client_snapshot?.name ||
    invoice.client?.company ||
    invoice.client?.name ||
    'client';
  const slug = clientName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const safeNumber = invoice.number.replace(/[^a-zA-Z0-9\-_]+/g, '-');
  return `${safeNumber}-${slug || 'invoice'}.pdf`;
}

export interface InvoicePdfDocumentProps {
  invoice: InvoiceWithRelations;
  siteUrl?: string;
}

export function InvoicePdfDocument({
  invoice,
  siteUrl,
}: InvoicePdfDocumentProps) {
  const locale: Locale = invoice.locale === 'id' ? 'id' : 'en';
  const t = LABELS[locale];
  const biz = resolveBusinessSnapshot(invoice);
  const client = resolveClientSnapshot(invoice);
  const items = [...invoice.items].sort((a, b) => a.position - b.position);
  const resolvedSiteUrl = (
    siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://tagihin.id'
  ).replace(/\/$/, '');

  const showOnlineLink =
    Boolean(invoice.public_token) &&
    invoice.status !== 'draft' &&
    invoice.status !== 'void';

  const discountLabel =
    invoice.discount_type === 'percent' && invoice.discount_value > 0
      ? `${t.discount} (${formatPercent(invoice.discount_value / 1000, locale)}%)`
      : t.discount;

  return (
    <Document
      title={`${t.invoice} ${invoice.number}`}
      author={biz.name}
      subject={`${t.invoice} ${invoice.number} - ${client.company || client.name}`}
      creator="Tagihin"
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.businessCol}>
            <Text style={styles.businessName}>{biz.name}</Text>
            {biz.legal_name && biz.legal_name !== biz.name && (
              <Text style={styles.businessMeta}>{biz.legal_name}</Text>
            )}
            {biz.address && (
              <Text style={styles.businessMeta}>{biz.address}</Text>
            )}
            {biz.email && <Text style={styles.businessMeta}>{biz.email}</Text>}
            {biz.phone && <Text style={styles.businessMeta}>{biz.phone}</Text>}
            {biz.npwp && (
              <Text style={styles.businessMeta}>
                {t.npwp}: {biz.npwp}
              </Text>
            )}
          </View>

          <View style={styles.titleRow}>
            {invoice.status === 'paid' && (
              <View style={[styles.stampWrap, styles.stampPaid]}>
                <Text style={styles.stampTextPaid}>{t.paidStamp}</Text>
              </View>
            )}
            {invoice.status === 'void' && (
              <View style={[styles.stampWrap, styles.stampVoid]}>
                <Text style={styles.stampTextVoid}>{t.voidStamp}</Text>
              </View>
            )}

            <View style={styles.titleCol}>
              <Text style={styles.invoiceTitle}>{t.invoice}</Text>
              <Text style={styles.invoiceNumber}>{invoice.number}</Text>
            </View>
          </View>
        </View>

        {/* Meta grid */}
        <View style={styles.metaGrid}>
          <View style={styles.billedToCol}>
            <Text style={styles.metaLabel}>{t.billedTo}</Text>
            <Text style={styles.metaValue}>
              {client.company || client.name}
            </Text>
            {client.company && client.name !== client.company && (
              <Text style={styles.metaSubValue}>{client.name}</Text>
            )}
            {client.address && (
              <Text style={styles.metaSubValue}>{client.address}</Text>
            )}
            {client.email && (
              <Text style={styles.metaSubValue}>{client.email}</Text>
            )}
            {client.npwp && (
              <Text style={styles.metaSubValue}>
                {t.npwp}: {client.npwp}
              </Text>
            )}
          </View>

          <View style={styles.datesCol}>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>{t.issueDate}</Text>
              <Text style={styles.metaValue}>
                {formatDisplayDate(invoice.issue_date, locale)}
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>{t.dueDate}</Text>
              <Text style={styles.metaValue}>
                {formatDisplayDate(invoice.due_date, locale)}
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>{t.currency}</Text>
              <Text style={styles.metaValue}>{invoice.currency}</Text>
            </View>
          </View>
        </View>

        {/* Line items table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDesc]}>
              {t.description}
            </Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>{t.qty}</Text>
            <Text style={[styles.tableHeaderCell, styles.colUnitPrice]}>
              {t.unitPrice}
            </Text>
            <Text style={[styles.tableHeaderCell, styles.colAmount]}>
              {t.amount}
            </Text>
          </View>

          {items.map((item) => (
            <View key={item.id} style={styles.tableRow} wrap={false}>
              <View style={styles.colDesc}>
                <Text style={styles.itemDescription}>{item.description}</Text>
                {item.unit && (
                  <Text style={styles.itemUnit}>{item.unit}</Text>
                )}
              </View>
              <Text style={[styles.numericCell, styles.colQty]}>
                {formatQuantity(item.quantity, locale)}
              </Text>
              <Text style={[styles.numericCell, styles.colUnitPrice]}>
                {formatMoney(item.unit_price, invoice.currency, locale)}
              </Text>
              <Text style={[styles.numericCell, styles.colAmount]}>
                {formatMoney(item.amount, invoice.currency, locale)}
              </Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection} wrap={false}>
          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{t.subtotal}</Text>
              <Text style={styles.totalValue}>
                {formatMoney(invoice.subtotal, invoice.currency, locale)}
              </Text>
            </View>

            {invoice.discount_total > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{discountLabel}</Text>
                <Text style={styles.totalValue}>
                  -{formatMoney(invoice.discount_total, invoice.currency, locale)}
                </Text>
              </View>
            )}

            {invoice.taxes.map((tax) => (
              <View key={tax.id} style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  {tax.name} ({formatPercent(tax.rate, locale)}%)
                </Text>
                <Text style={styles.totalValue}>
                  {tax.is_withholding ? '-' : '+'}
                  {formatMoney(tax.amount, invoice.currency, locale)}
                </Text>
              </View>
            ))}

            <View style={styles.totalDivider} />

            <View style={styles.totalRow}>
              <Text style={styles.grandTotalLabel}>{t.total}</Text>
              <Text style={styles.grandTotalValue}>
                {formatMoney(invoice.total, invoice.currency, locale)}
              </Text>
            </View>

            {invoice.amount_paid > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{t.amountPaid}</Text>
                <Text style={styles.totalValue}>
                  -{formatMoney(invoice.amount_paid, invoice.currency, locale)}
                </Text>
              </View>
            )}

            <View style={styles.amountDueCallout}>
              <Text style={styles.amountDueLabel}>{t.amountDue}</Text>
              <Text style={styles.amountDueValue}>
                {formatMoney(invoice.amount_due, invoice.currency, locale)}
              </Text>
            </View>
          </View>
        </View>

        {/* Footer: bank details, notes, terms, online link */}
        <View style={styles.footerSection} wrap={false}>
          <View style={styles.footerGrid}>
            {biz.bank && (
              <View style={styles.footerCol}>
                <Text style={styles.footerHeading}>{t.bankTransfer}</Text>
                <Text style={styles.footerStrong}>{biz.bank.bank_name}</Text>
                <Text style={styles.footerText}>
                  {t.accountName}: {biz.bank.account_name}
                </Text>
                <Text style={styles.footerText}>
                  {t.accountNumber}: {biz.bank.account_number}
                </Text>
              </View>
            )}

            {(invoice.notes || invoice.terms) && (
              <View style={styles.footerCol}>
                {invoice.notes && (
                  <View style={{ marginBottom: invoice.terms ? 10 : 0 }}>
                    <Text style={styles.footerHeading}>{t.notes}</Text>
                    <Text style={styles.footerText}>{invoice.notes}</Text>
                  </View>
                )}
                {invoice.terms && (
                  <View>
                    <Text style={styles.footerHeading}>{t.terms}</Text>
                    <Text style={styles.footerText}>{invoice.terms}</Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View style={styles.payOnlineBar}>
            <Text style={styles.payOnlineText}>
              {showOnlineLink
                ? `${t.payOnline} ${resolvedSiteUrl}/i/${invoice.public_token}`
                : `${biz.name} · ${invoice.number}`}
            </Text>
            <Text style={styles.brandMark}>Tagihin</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

/**
 * Render an InvoiceWithRelations to an A4 PDF Buffer in Node runtime.
 */
export async function renderInvoicePdfBuffer(
  invoice: InvoiceWithRelations,
  options?: { siteUrl?: string },
): Promise<Buffer> {
  // Ensure ESM pdfkit instance used by @react-pdf/renderer also has standard fonts registered
  const pdfkitEsm = await import('pdfkit');
  if (typeof pdfkitEsm.registerStdFonts === 'function') {
    pdfkitEsm.registerStdFonts(...STD_FONTS);
  }

  const buffer = await renderToBuffer(
    <InvoicePdfDocument invoice={invoice} siteUrl={options?.siteUrl} />,
  );
  return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
}
