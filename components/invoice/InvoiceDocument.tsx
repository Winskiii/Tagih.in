'use client';

import * as React from 'react';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type {
  BankAccount,
  Business,
  BusinessSnapshot,
  Client,
  ClientSnapshot,
  CurrencyCode,
  DiscountType,
  InvoiceStatus,
  InvoiceWithRelations,
  Locale,
} from '@/lib/types';

export interface InvoiceDocumentLineItem {
  id: string;
  description: string;
  quantity: number;
  unit?: string | null;
  unit_price: number; // integer minor units
  amount: number; // integer minor units
}

export interface InvoiceDocumentTax {
  id: string;
  name: string;
  rate: number;
  is_withholding: boolean;
  amount: number; // integer minor units
}

export interface InvoiceDocumentData {
  number: string;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string;
  currency: CurrencyCode;
  locale: Locale;
  discount_type: DiscountType;
  discount_value: number;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  amount_paid: number;
  amount_due: number;
  notes?: string | null;
  terms?: string | null;
  public_token?: string | null;
  business: BusinessSnapshot;
  client: ClientSnapshot;
  items: InvoiceDocumentLineItem[];
  taxes: InvoiceDocumentTax[];
}

const DOC_LABELS: Record<
  Locale,
  {
    invoice: string;
    billedTo: string;
    issueDate: string;
    dueDate: string;
    currency: string;
    description: string;
    qty: string;
    rate: string;
    amount: string;
    subtotal: string;
    discount: string;
    total: string;
    amountPaid: string;
    amountDue: string;
    bankTransfer: string;
    accountName: string;
    accountNumber: string;
    notes: string;
    terms: string;
    payOnline: string;
    paidStamp: string;
    voidStamp: string;
    npwp: string;
    noItems: string;
    noClient: string;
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
    rate: 'Rate',
    amount: 'Amount',
    subtotal: 'Subtotal',
    discount: 'Discount',
    total: 'Total',
    amountPaid: 'Amount paid',
    amountDue: 'Amount due',
    bankTransfer: 'Bank transfer details',
    accountName: 'Account name',
    accountNumber: 'Account number',
    notes: 'Notes',
    terms: 'Payment terms',
    payOnline: 'Pay online at',
    paidStamp: 'Paid',
    voidStamp: 'Void',
    npwp: 'NPWP',
    noItems: 'Add line items to see them appear here.',
    noClient: 'Select a client',
  },
  id: {
    invoice: 'Invoice',
    billedTo: 'Ditagihkan kepada',
    issueDate: 'Tanggal terbit',
    dueDate: 'Jatuh tempo',
    currency: 'Mata uang',
    description: 'Deskripsi',
    qty: 'Jml',
    rate: 'Harga',
    amount: 'Jumlah',
    subtotal: 'Subtotal',
    discount: 'Diskon',
    total: 'Total',
    amountPaid: 'Sudah dibayar',
    amountDue: 'Total tagihan',
    bankTransfer: 'Detail transfer bank',
    accountName: 'Atas nama',
    accountNumber: 'No. rekening',
    notes: 'Catatan',
    terms: 'Ketentuan pembayaran',
    payOnline: 'Bayar online di',
    paidStamp: 'Lunas',
    voidStamp: 'Batal',
    npwp: 'NPWP',
    noItems: 'Tambahkan layanan atau item untuk melihat rincian di sini.',
    noClient: 'Pilih klien',
  },
};

function formatDisplayDate(isoDate: string, locale: Locale): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return isoDate;
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

function formatQty(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(value);
}

function formatPercent(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(value);
}

function buildBusinessAddress(business: Business): string | null {
  const parts = [
    business.address_line1,
    business.address_line2,
    [business.city, business.province, business.postal_code]
      .filter(Boolean)
      .join(', '),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join('\n') : null;
}

export function makeBusinessSnapshot(
  business: Business,
  bankAccount: BankAccount | null,
): BusinessSnapshot {
  return {
    name: business.name,
    legal_name: business.legal_name,
    email: business.email,
    phone: business.phone,
    address: buildBusinessAddress(business),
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

export function makeClientSnapshot(client: Client | null): ClientSnapshot {
  if (!client) {
    return { name: '' };
  }
  return {
    name: client.name,
    company: client.company,
    email: client.email,
    phone: client.phone,
    address: client.address,
    npwp: client.npwp,
  };
}

export function invoiceToDocumentData(
  invoice: InvoiceWithRelations,
): InvoiceDocumentData {
  const businessSnapshot: BusinessSnapshot =
    invoice.business_snapshot ??
    makeBusinessSnapshot(invoice.business, invoice.bank_account);

  const clientSnapshot: ClientSnapshot =
    invoice.client_snapshot ?? makeClientSnapshot(invoice.client);

  return {
    number: invoice.number,
    status: invoice.status,
    issue_date: invoice.issue_date,
    due_date: invoice.due_date,
    currency: invoice.currency,
    locale: invoice.locale,
    discount_type: invoice.discount_type,
    discount_value: invoice.discount_value,
    subtotal: invoice.subtotal,
    discount_total: invoice.discount_total,
    tax_total: invoice.tax_total,
    total: invoice.total,
    amount_paid: invoice.amount_paid,
    amount_due: invoice.amount_due,
    notes: invoice.notes,
    terms: invoice.terms,
    public_token: invoice.public_token,
    business: businessSnapshot,
    client: clientSnapshot,
    items: [...invoice.items]
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: item.unit_price,
        amount: item.amount,
      })),
    taxes: invoice.taxes.map((tax) => ({
      id: tax.id,
      name: tax.name,
      rate: tax.rate,
      is_withholding: tax.is_withholding,
      amount: tax.amount,
    })),
  };
}

export interface InvoiceDocumentProps {
  invoice?: InvoiceWithRelations;
  data?: InvoiceDocumentData;
  siteHost?: string;
  compact?: boolean;
  className?: string;
}

function getMonogram(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'T';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function InvoiceDocument({
  invoice,
  data,
  siteHost = 'tagihin.id',
  compact = false,
  className,
}: InvoiceDocumentProps) {
  const doc = React.useMemo(() => {
    if (data) return data;
    if (invoice) return invoiceToDocumentData(invoice);
    return null;
  }, [data, invoice]);

  if (!doc) return null;

  const docLocale: Locale = doc.locale === 'id' ? 'id' : 'en';
  const t = DOC_LABELS[docLocale];
  const isPaid = doc.status === 'paid';
  const isVoid = doc.status === 'void';
  const showOnlineLink =
    Boolean(doc.public_token) && doc.status !== 'draft' && doc.status !== 'void';

  const discountLabel =
    doc.discount_type === 'percent' && doc.discount_value > 0
      ? `${t.discount} (${formatPercent(doc.discount_value / 1000, docLocale)}%)`
      : t.discount;

  const logoSrc =
    doc.business.logo_path &&
    (doc.business.logo_path.startsWith('http://') ||
      doc.business.logo_path.startsWith('https://') ||
      doc.business.logo_path.startsWith('/') ||
      doc.business.logo_path.startsWith('data:'))
      ? doc.business.logo_path
      : null;

  return (
    <article
      lang={docLocale}
      aria-label={`${t.invoice} ${doc.number}`}
      className={cn(
        'steep-invoice-sheet relative overflow-hidden rounded-[20px] bg-white text-[#17191c] shadow-[var(--shadow-subtle-3)]',
        compact ? 'p-6 sm:p-8' : 'p-8 md:p-12',
        className,
      )}
    >
      {/* Header */}
      <header className="flex flex-col justify-between gap-6 border-b border-[#ececec] pb-7 sm:flex-row sm:items-start">
        <div className="flex items-start gap-4 max-w-[360px]">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt={doc.business.name ? `${doc.business.name} logo` : 'Business logo'}
              className="h-12 w-12 shrink-0 rounded-[12px] border border-[#ececec] object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#17191c] font-serif-display text-[18px] text-white"
            >
              {getMonogram(doc.business.name)}
            </div>
          )}

          <div className="min-w-0">
            <h2 className="text-[18px] font-[480] leading-[1.3] text-[#17191c]">
              {doc.business.name}
            </h2>
            {doc.business.legal_name &&
              doc.business.legal_name !== doc.business.name && (
                <p className="mt-0.5 text-[13px] text-[#777b86]">
                  {doc.business.legal_name}
                </p>
              )}
            {doc.business.address && (
              <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.45] text-[#777b86]">
                {doc.business.address}
              </p>
            )}
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-[#777b86]">
              {doc.business.email && <span>{doc.business.email}</span>}
              {doc.business.phone && <span>{doc.business.phone}</span>}
            </div>
            {doc.business.npwp && (
              <p className="mt-1 text-[13px] text-[#777b86] tabular-nums">
                {t.npwp}: {doc.business.npwp}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start justify-between gap-5 sm:justify-end shrink-0">
          {(isPaid || isVoid) && (
            <div
              role="status"
              aria-label={isPaid ? t.paidStamp : t.voidStamp}
              className={cn(
                'pointer-events-none select-none mt-1 inline-flex items-center justify-center -rotate-6 rounded-[10px] border-[1.5px] px-3.5 py-1.5',
                isPaid
                  ? 'steep-paid-stamp border-[#15803d] bg-[#f0fdf4] text-[#15803d]'
                  : 'border-[#a3a6af] text-[#a3a6af]',
              )}
            >
              <span className="font-serif-display text-[20px] sm:text-[24px] leading-none tracking-[0.04em]">
                {isPaid ? t.paidStamp : t.voidStamp}
              </span>
            </div>
          )}

          <div className="sm:text-right">
            <h1 className="font-serif-display text-[36px] md:text-[44px] leading-[1.08] tracking-[-0.66px] text-[#17191c]">
              {t.invoice}
            </h1>
            <p className="mt-1.5 text-[14px] text-[#979799] tabular-nums">
              {doc.number}
            </p>
          </div>
        </div>
      </header>

      {/* 4-column meta strip */}
      <section className="mt-7 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <p className="text-[13px] text-[#979799]">{t.billedTo}</p>
          {doc.client.name || doc.client.company ? (
            <div className="mt-1">
              <p className="text-[15px] font-[450] leading-[1.35] text-[#17191c]">
                {doc.client.company || doc.client.name}
              </p>
              {doc.client.company &&
                doc.client.name &&
                doc.client.name !== doc.client.company && (
                  <p className="mt-0.5 text-[13px] text-[#777b86]">
                    {doc.client.name}
                  </p>
                )}
              {doc.client.address && (
                <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.4] text-[#777b86]">
                  {doc.client.address}
                </p>
              )}
              {doc.client.email && (
                <p className="mt-0.5 break-all text-[13px] text-[#777b86]">
                  {doc.client.email}
                </p>
              )}
              {doc.client.npwp && (
                <p className="mt-0.5 text-[12px] text-[#777b86] tabular-nums">
                  {t.npwp}: {doc.client.npwp}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-[14px] text-[#a3a6af]">{t.noClient}</p>
          )}
        </div>

        <div>
          <p className="text-[13px] text-[#979799]">{t.issueDate}</p>
          <p className="mt-1 text-[15px] text-[#17191c] tabular-nums">
            {formatDisplayDate(doc.issue_date, docLocale)}
          </p>
        </div>

        <div>
          <p className="text-[13px] text-[#979799]">{t.dueDate}</p>
          <p className="mt-1 text-[15px] font-[450] text-[#17191c] tabular-nums">
            {formatDisplayDate(doc.due_date, docLocale)}
          </p>
        </div>

        <div>
          <p className="text-[13px] text-[#979799]">{t.currency}</p>
          <p className="mt-1 text-[15px] text-[#17191c]">{doc.currency}</p>
        </div>
      </section>

      {/* Hairline line-items table */}
      <section className="mt-8">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#ececec]">
                <th className="pb-3 pr-4 text-[13px] font-normal text-[#979799]">
                  {t.description}
                </th>
                <th className="pb-3 px-3 text-right text-[13px] font-normal text-[#979799] w-16">
                  {t.qty}
                </th>
                <th className="pb-3 px-3 text-right text-[13px] font-normal text-[#979799] whitespace-nowrap">
                  {t.rate}
                </th>
                <th className="pb-3 pl-3 text-right text-[13px] font-normal text-[#979799] whitespace-nowrap">
                  {t.amount}
                </th>
              </tr>
            </thead>
            <tbody>
              {doc.items.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 text-center text-[14px] text-[#a3a6af]"
                  >
                    {t.noItems}
                  </td>
                </tr>
              ) : (
                doc.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[#ececec] align-top"
                  >
                    <td className="py-3.5 pr-4 text-[14px] leading-[1.45] text-[#17191c]">
                      <div className="whitespace-pre-line">
                        {item.description || (
                          <span className="text-[#a3a6af]">—</span>
                        )}
                      </div>
                      {item.unit && (
                        <span className="mt-0.5 block text-[12px] text-[#777b86]">
                          {item.unit}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[14px] text-[#17191c] tabular-nums whitespace-nowrap">
                      {formatQty(item.quantity, docLocale)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                      {formatMoney(item.unit_price, doc.currency, docLocale)}
                    </td>
                    <td className="py-3.5 pl-3 text-right text-[14px] font-[450] text-[#17191c] tabular-nums whitespace-nowrap">
                      {formatMoney(item.amount, doc.currency, docLocale)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Right-aligned totals + Blush Peach Amount due callout */}
      <section className="mt-7 flex justify-end">
        <div className="w-full max-w-[300px] space-y-2">
          <div className="flex items-baseline justify-between gap-4 text-[14px]">
            <span className="text-[#777b86]">{t.subtotal}</span>
            <span className="text-[#17191c] tabular-nums whitespace-nowrap">
              {formatMoney(doc.subtotal, doc.currency, docLocale)}
            </span>
          </div>

          {doc.discount_total > 0 && (
            <div className="flex items-baseline justify-between gap-4 text-[14px]">
              <span className="text-[#777b86]">{discountLabel}</span>
              <span className="text-[#17191c] tabular-nums whitespace-nowrap">
                -{formatMoney(doc.discount_total, doc.currency, docLocale)}
              </span>
            </div>
          )}

          {doc.taxes.map((tax) => (
            <div
              key={tax.id}
              className="flex items-baseline justify-between gap-4 text-[14px]"
            >
              <span className="text-[#777b86]">
                {tax.name} ({formatPercent(tax.rate, docLocale)}%)
              </span>
              <span className="text-[#17191c] tabular-nums whitespace-nowrap">
                {tax.is_withholding ? '-' : '+'}
                {formatMoney(tax.amount, doc.currency, docLocale)}
              </span>
            </div>
          ))}

          <div className="my-2 border-t border-[#ececec]" />

          <div className="flex items-baseline justify-between gap-4 text-[15px]">
            <span className="font-[450] text-[#17191c]">{t.total}</span>
            <span className="font-[480] text-[#17191c] tabular-nums whitespace-nowrap">
              {formatMoney(doc.total, doc.currency, docLocale)}
            </span>
          </div>

          {doc.amount_paid > 0 && (
            <div className="flex items-baseline justify-between gap-4 text-[14px]">
              <span className="text-[#777b86]">{t.amountPaid}</span>
              <span className="text-[#17191c] tabular-nums whitespace-nowrap">
                -{formatMoney(doc.amount_paid, doc.currency, docLocale)}
              </span>
            </div>
          )}

          {/* Single Blush Peach + Sienna Amount Due Callout */}
          <div className="!mt-4 flex items-center justify-between gap-3 rounded-[16px] bg-[#fbe1d1] px-4 py-3.5 text-[#5d2a1a]">
            <span className="text-[14px] font-[450]">{t.amountDue}</span>
            <span className="text-[20px] sm:text-[22px] font-[500] leading-none tabular-nums whitespace-nowrap">
              {formatMoney(doc.amount_due, doc.currency, docLocale)}
            </span>
          </div>
        </div>
      </section>

      {/* Footer: Bank transfer details, Notes, Terms */}
      {(doc.business.bank || doc.notes || doc.terms || showOnlineLink) && (
        <footer className="mt-10 border-t border-[#ececec] pt-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {doc.business.bank && (
              <div>
                <p className="text-[13px] text-[#979799]">{t.bankTransfer}</p>
                <p className="mt-1.5 text-[14px] font-[450] text-[#17191c]">
                  {doc.business.bank.bank_name}
                </p>
                <p className="mt-0.5 text-[13px] text-[#777b86]">
                  {t.accountName}: {doc.business.bank.account_name}
                </p>
                <p className="mt-0.5 text-[13px] text-[#777b86] tabular-nums">
                  {t.accountNumber}: {doc.business.bank.account_number}
                </p>
              </div>
            )}

            {(doc.notes || doc.terms) && (
              <div className="space-y-4">
                {doc.notes && (
                  <div>
                    <p className="text-[13px] text-[#979799]">{t.notes}</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.5] text-[#777b86]">
                      {doc.notes}
                    </p>
                  </div>
                )}
                {doc.terms && (
                  <div>
                    <p className="text-[13px] text-[#979799]">{t.terms}</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.5] text-[#777b86]">
                      {doc.terms}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#ececec] pt-4 text-[12px] text-[#979799]">
            <span>
              {showOnlineLink
                ? `${t.payOnline} ${siteHost}/i/${doc.public_token}`
                : `${doc.business.name} · ${doc.number}`}
            </span>
            <span className="font-serif-display text-[14px] text-[#979799]">
              Tagihin
            </span>
          </div>
        </footer>
      )}
    </article>
  );
}
