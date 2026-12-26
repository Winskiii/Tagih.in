'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, Download } from 'lucide-react';
import { buttonStyles, Card, Logo } from '@/components/ui';
import { formatMoney } from '@/lib/money';
import type { CurrencyCode, InvoiceStatus, Locale } from '@/lib/types';

export interface PublicThanksClientProps {
  token: string;
  invoiceNumber: string;
  businessName: string;
  currency: CurrencyCode;
  locale: Locale;
  initialStatus: InvoiceStatus;
  initialAmountPaid: number;
  initialTotal: number;
  initialPaidAt: string | null;
}

const COPY: Record<
  Locale,
  {
    title: string;
    pending: string;
    timedOut: string;
    paidMessage: string;
    invoiceLabel: string;
    amountPaidLabel: string;
    paidAtLabel: string;
    downloadPdf: string;
    backToInvoice: string;
    poweredBy: string;
  }
> = {
  en: {
    title: 'Thank you.',
    pending: 'Confirming your payment…',
    timedOut:
      "We'll email you a receipt as soon as your payment finishes confirming.",
    paidMessage: 'Your payment has been received. A receipt is ready.',
    invoiceLabel: 'Invoice',
    amountPaidLabel: 'Amount paid',
    paidAtLabel: 'Confirmed on',
    downloadPdf: 'Download PDF receipt',
    backToInvoice: 'Return to invoice →',
    poweredBy: 'Invoiced with',
  },
  id: {
    title: 'Terima kasih.',
    pending: 'Mengonfirmasi pembayaranmu…',
    timedOut:
      'Kami akan mengirim kwitansi lewat email segera setelah pembayaran dikonfirmasi.',
    paidMessage: 'Pembayaranmu telah diterima. Kwitansi sudah siap.',
    invoiceLabel: 'Invoice',
    amountPaidLabel: 'Jumlah dibayar',
    paidAtLabel: 'Dikonfirmasi pada',
    downloadPdf: 'Unduh kwitansi PDF',
    backToInvoice: 'Kembali ke invoice →',
    poweredBy: 'Dibuat dengan',
  },
};

function formatDateTime(iso: string, locale: Locale): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(dt);
}

export function PublicThanksClient({
  token,
  invoiceNumber,
  businessName,
  currency,
  locale,
  initialStatus,
  initialAmountPaid,
  initialTotal,
  initialPaidAt,
}: PublicThanksClientProps) {
  const copy = COPY[locale === 'id' ? 'id' : 'en'];

  const [status, setStatus] = React.useState<InvoiceStatus>(initialStatus);
  const [amountPaid, setAmountPaid] = React.useState<number>(initialAmountPaid);
  const [paidAt, setPaidAt] = React.useState<string | null>(initialPaidAt);
  const [timedOut, setTimedOut] = React.useState(false);

  const isPaid = status === 'paid';

  React.useEffect(() => {
    if (isPaid) return;

    let active = true;
    let attempts = 0;
    const maxAttempts = 20; // 20 × 3s = 60 seconds

    const poll = async () => {
      if (!active) return;
      attempts += 1;

      try {
        const res = await fetch(
          `/api/public/${encodeURIComponent(token)}/status`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            status: InvoiceStatus;
            amount_paid: number;
            paid_at: string | null;
          };
          if (!active) return;
          setStatus(data.status);
          setAmountPaid(data.amount_paid);
          setPaidAt(data.paid_at);

          if (data.status === 'paid') {
            return;
          }
        }
      } catch {
        // Retry on transient error
      }

      if (attempts >= maxAttempts) {
        if (active) setTimedOut(true);
        return;
      }
    };

    const interval = setInterval(() => {
      void poll();
    }, 3000);

    // Run one immediate check right after mount in case webhook settled during redirect
    void poll();

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isPaid, token]);

  const pdfHref = `/api/public/${encodeURIComponent(token)}/pdf?disposition=inline`;
  const invoiceHref = `/i/${encodeURIComponent(token)}`;

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafb] text-[#17191c]">
      {/* Minimal Header */}
      <header className="border-b border-[#ececec] bg-[#fafafb]">
        <div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="font-serif-display inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#17191c] text-[18px] text-white"
            >
              {businessName.slice(0, 1).toUpperCase()}
            </span>
            <span className="text-[16px] font-[450] text-[#17191c]">
              {businessName}
            </span>
          </div>
          <span className="tabular-nums text-[14px] text-[#777b86]">
            {invoiceNumber}
          </span>
        </div>
      </header>

      {/* Main Confirmation Card */}
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center px-5 py-14">
        <Card variant="artifact" padding="xl" className="w-full text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f2f3]">
            {isPaid ? (
              <span className="steep-paid-check inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#dcfce7] text-[#15803d]">
                <Check className="h-5 w-5" strokeWidth={2} />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="inline-block h-5 w-5 animate-spin rounded-full border-[1.5px] border-[#17191c] border-t-transparent"
              />
            )}
          </div>

          <h1 className="font-serif-display mt-6 text-[42px] font-normal leading-[1.15] tracking-[-0.66px] text-[#17191c] sm:text-[54px]">
            {copy.title}
          </h1>

          <p className="mt-3 text-[16px] leading-[1.5] text-[#777b86]">
            {isPaid
              ? copy.paidMessage
              : timedOut
                ? copy.timedOut
                : copy.pending}
          </p>

          {/* Receipt Summary */}
          <div className="mt-8 space-y-3 rounded-[16px] bg-[#f2f2f3] p-5 text-left text-[15px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#6b6f7a]">{copy.invoiceLabel}</span>
              <span className="tabular-nums font-[450] text-[#17191c]">
                {invoiceNumber}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#6b6f7a]">{copy.amountPaidLabel}</span>
              <span className="tabular-nums font-[480] text-[#17191c]">
                {formatMoney(amountPaid || initialTotal, currency, locale)}
              </span>
            </div>
            {isPaid && paidAt && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#6b6f7a]">{copy.paidAtLabel}</span>
                <span className="tabular-nums text-[#17191c]">
                  {formatDateTime(paidAt, locale)}
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col items-center gap-4">
            <a
              href={pdfHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({
                variant: 'primary',
                size: 'md',
                className: 'w-full',
              })}
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              {copy.downloadPdf}
            </a>

            <a
              href={invoiceHref}
              className="text-[15px] text-[#17191c] underline-offset-4 hover:underline"
            >
              {copy.backToInvoice}
            </a>
          </div>
        </Card>
      </main>

      <footer className="pb-10 flex items-center justify-center gap-2 text-[14px] text-[#777b86]">
        <span>{copy.poweredBy}</span>
        <Link
          href="/"
          className="inline-flex items-center hover:opacity-75 transition-opacity"
        >
          <Logo size="sm" />
        </Link>
      </footer>
    </div>
  );
}
