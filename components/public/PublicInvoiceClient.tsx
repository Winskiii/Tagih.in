'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  Download,
  Landmark,
  Link2,
  QrCode,
  Smartphone,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Logo,
  Modal,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { formatMoney } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import type {
  BusinessSnapshot,
  ClientSnapshot,
  CurrencyCode,
  DisplayInvoiceStatus,
  InvoiceWithRelations,
  Locale,
  PaymentMethod,
  PaymentProviderName,
} from '@/lib/types';

export interface PublicInvoiceClientProps {
  invoice: InvoiceWithRelations;
}

const COPY: Record<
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
    payNow: string;
    downloadPdf: string;
    bankTransfer: string;
    bankDetails: string;
    accountName: string;
    accountNumber: string;
    copyNumber: string;
    copied: string;
    copyLink: string;
    linkCopied: string;
    copyFallback: string;
    notes: string;
    terms: string;
    npwp: string;
    paidStamp: string;
    voidStamp: string;
    paidTitle: string;
    paidOn: string;
    voidTitle: string;
    voidReason: string;
    overdueNote: string;
    acceptedMethods: string;
    onlineDisabledNote: string;
    onlineDisabledNoBankNote: string;
    createOwnTitle: string;
    createOwnCta: string;
    poweredBy: string;
    demoTitle: string;
    demoSubtitle: string;
    demoSelectMethod: string;
    demoComplete: string;
    cancel: string;
    statusLabels: Record<DisplayInvoiceStatus, string>;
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
    payNow: 'Pay now',
    downloadPdf: 'Download PDF',
    bankTransfer: 'Or transfer directly',
    bankDetails: 'Bank transfer details',
    accountName: 'Account name',
    accountNumber: 'Account number',
    copyNumber: 'Copy number',
    copied: 'Account number copied',
    copyLink: 'Copy invoice link',
    linkCopied: 'Invoice link copied',
    copyFallback: 'Unable to copy automatically',
    notes: 'Notes',
    terms: 'Terms',
    npwp: 'NPWP',
    paidStamp: 'Paid',
    voidStamp: 'Void',
    paidTitle: 'Paid in full. Thank you.',
    paidOn: 'Paid on',
    voidTitle: 'This invoice is no longer valid.',
    voidReason: 'Reason:',
    overdueNote: 'Past due date',
    acceptedMethods: 'Accepted payment methods',
    onlineDisabledNote:
      'Online checkout is not enabled for this invoice. Please transfer using the bank details below.',
    onlineDisabledNoBankNote:
      'Download a PDF copy of this invoice or contact the sender for payment instructions.',
    createOwnTitle: 'Need to send a clean invoice like this?',
    createOwnCta: 'Create your own invoice with Tagihin',
    poweredBy: 'Invoiced with',
    demoTitle: 'Simulated checkout',
    demoSubtitle:
      'Running in sandbox demo mode. Choose a payment method below to settle this invoice immediately.',
    demoSelectMethod: 'Choose payment method',
    demoComplete: 'Complete demo payment',
    cancel: 'Cancel',
    statusLabels: {
      draft: 'Draft',
      sent: 'Sent',
      viewed: 'Viewed',
      partially_paid: 'Partially paid',
      paid: 'Paid',
      overdue: 'Overdue',
      void: 'Void',
    },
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
    amountDue: 'Total tagihan',
    payNow: 'Bayar sekarang',
    downloadPdf: 'Unduh PDF',
    bankTransfer: 'Atau transfer langsung',
    bankDetails: 'Detail transfer bank',
    accountName: 'Atas nama',
    accountNumber: 'No. rekening',
    copyNumber: 'Salin nomor',
    copied: 'Nomor rekening disalin',
    copyLink: 'Salin tautan invoice',
    linkCopied: 'Tautan invoice disalin',
    copyFallback: 'Tidak dapat menyalin secara otomatis',
    notes: 'Catatan',
    terms: 'Syarat & ketentuan',
    npwp: 'NPWP',
    paidStamp: 'Lunas',
    voidStamp: 'Batal',
    paidTitle: 'Lunas. Terima kasih.',
    paidOn: 'Dibayar pada',
    voidTitle: 'Invoice ini tidak lagi berlaku.',
    voidReason: 'Alasan:',
    overdueNote: 'Melewati jatuh tempo',
    acceptedMethods: 'Metode pembayaran tersedia',
    onlineDisabledNote:
      'Pembayaran online tidak diaktifkan untuk invoice ini. Silakan transfer melalui rekening bank di bawah.',
    onlineDisabledNoBankNote:
      'Unduh salinan PDF invoice ini atau hubungi pengirim untuk instruksi pembayaran.',
    createOwnTitle: 'Ingin kirim invoice serapi ini juga?',
    createOwnCta: 'Buat invoice kamu sendiri dengan Tagihin',
    poweredBy: 'Dibuat dengan',
    demoTitle: 'Simulasi pembayaran',
    demoSubtitle:
      'Berjalan dalam mode demo sandbox. Pilih metode pembayaran di bawah untuk langsung melunasi invoice ini.',
    demoSelectMethod: 'Pilih metode pembayaran',
    demoComplete: 'Selesaikan pembayaran demo',
    cancel: 'Batal',
    statusLabels: {
      draft: 'Draf',
      sent: 'Terkirim',
      viewed: 'Dilihat',
      partially_paid: 'Dibayar sebagian',
      paid: 'Lunas',
      overdue: 'Terlambat',
      void: 'Dibatalkan',
    },
  },
};

const PAYMENT_METHOD_LABELS = [
  'QRIS',
  'BCA VA',
  'Mandiri',
  'OVO',
  'DANA',
  'Visa',
  'Mastercard',
];

function formatDisplayDate(isoDate: string, locale: Locale): string {
  const raw = isoDate.slice(0, 10);
  const parts = raw.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatQty(qty: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(qty);
}

function formatPercent(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(value);
}

function resolveBusiness(invoice: InvoiceWithRelations): BusinessSnapshot {
  if (invoice.business_snapshot) return invoice.business_snapshot;
  const b = invoice.business;
  const address = [
    b.address_line1,
    b.address_line2,
    [b.city, b.province, b.postal_code].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join('\n');

  return {
    name: b.name,
    legal_name: b.legal_name,
    email: b.email,
    phone: b.phone,
    address: address || null,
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

function resolveClient(invoice: InvoiceWithRelations): ClientSnapshot {
  if (invoice.client_snapshot) return invoice.client_snapshot;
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

export function PublicInvoiceClient({ invoice }: PublicInvoiceClientProps) {
  const locale: Locale = invoice.locale === 'id' ? 'id' : 'en';
  const copy = COPY[locale];
  const { toast } = useToast();

  const biz = resolveBusiness(invoice);
  const client = resolveClient(invoice);
  const displayStatus = getDisplayStatus(invoice);
  const isPaid = invoice.status === 'paid';
  const isVoid = invoice.status === 'void';
  const canPayOnline =
    !isPaid &&
    !isVoid &&
    invoice.status !== 'draft' &&
    invoice.amount_due > 0 &&
    invoice.business.online_payments_enabled;
  const isGuestInvoice =
    !invoice.business.online_payments_enabled &&
    (invoice.status === 'sent' || invoice.status === 'draft');
  const createHref = locale === 'id' ? '/id/create' : '/create';

  const logoSrc =
    biz.logo_path &&
    (biz.logo_path.startsWith('http://') ||
      biz.logo_path.startsWith('https://') ||
      biz.logo_path.startsWith('/') ||
      biz.logo_path.startsWith('data:'))
      ? biz.logo_path
      : null;

  const formattedDue = formatMoney(
    invoice.amount_due,
    invoice.currency,
    locale
  );
  const formattedTotal = formatMoney(invoice.total, invoice.currency, locale);

  const [initiatingPay, setInitiatingPay] = React.useState(false);
  const [copiedBank, setCopiedBank] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const copyBankTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const copyLinkTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  React.useEffect(() => {
    return () => {
      if (copyBankTimerRef.current) clearTimeout(copyBankTimerRef.current);
      if (copyLinkTimerRef.current) clearTimeout(copyLinkTimerRef.current);
    };
  }, []);

  // Demo checkout modal state
  const [demoModalOpen, setDemoModalOpen] = React.useState(false);
  const [demoSession, setDemoSession] = React.useState<{
    provider: PaymentProviderName;
    amount: number;
    currency: CurrencyCode;
  } | null>(null);
  const [selectedMethod, setSelectedMethod] = React.useState<PaymentMethod>(
    invoice.currency === 'IDR' ? 'qris' : 'card'
  );
  const [completingDemo, setCompletingDemo] = React.useState(false);

  const demoMethods: Array<{
    value: PaymentMethod;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    {
      value: 'qris',
      label: 'QRIS',
      description: 'Instant QR scan from any Indonesian banking or e-wallet app',
      icon: QrCode,
    },
    {
      value: 'virtual_account',
      label: 'BCA Virtual Account',
      description: 'Automated VA confirmation via m-BCA, KlikBCA, or ATM',
      icon: Landmark,
    },
    {
      value: 'ewallet',
      label: 'OVO / DANA',
      description: 'Pay directly with OVO, DANA, or ShopeePay',
      icon: Smartphone,
    },
    {
      value: 'card',
      label: 'Card',
      description: 'Visa, Mastercard, or JCB credit and debit cards',
      icon: CreditCard,
    },
  ];

  const handlePrintPdfPreview = () => {
    const clientName = client.company || client.name || 'client';
    const slug = clientName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    const safeNum = invoice.number.replace(/[^a-zA-Z0-9\-_]+/g, '-');
    const previousTitle = document.title;
    document.title = `${safeNum}-${slug || 'invoice'}`;
    const restore = () => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    setTimeout(restore, 2000);
  };

  const handleCopyAccount = async () => {
    if (!biz.bank?.account_number) return;
    try {
      await navigator.clipboard.writeText(biz.bank.account_number);
      setCopiedBank(true);
      toast({ title: copy.copied, variant: 'success' });
      if (copyBankTimerRef.current) clearTimeout(copyBankTimerRef.current);
      copyBankTimerRef.current = setTimeout(() => setCopiedBank(false), 2200);
    } catch {
      toast({
        title: copy.copyFallback,
        description: biz.bank.account_number,
        variant: 'default',
      });
    }
  };

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast({ title: copy.linkCopied, variant: 'success' });
      if (copyLinkTimerRef.current) clearTimeout(copyLinkTimerRef.current);
      copyLinkTimerRef.current = setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      toast({
        title: copy.copyFallback,
        description: shareUrl,
        variant: 'default',
      });
    }
  };

  const handlePayNow = async () => {
    setInitiatingPay(true);
    try {
      const res = await fetch(
        `/api/public/${encodeURIComponent(invoice.public_token)}/pay`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        mode?: 'live' | 'demo';
        url?: string;
        provider?: PaymentProviderName;
        amount?: number;
        currency?: CurrencyCode;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Unable to start checkout.');
      }

      if (data.mode === 'live' && data.url) {
        window.location.assign(data.url);
        return;
      }

      if (data.mode === 'demo') {
        const provider = data.provider ?? (invoice.currency === 'IDR' ? 'xendit' : 'stripe');
        setDemoSession({
          provider,
          amount: data.amount ?? invoice.amount_due,
          currency: data.currency ?? invoice.currency,
        });
        setSelectedMethod(provider === 'xendit' ? 'qris' : 'card');
        setDemoModalOpen(true);
      }
    } catch (err) {
      toast({
        title: 'Checkout unavailable',
        description:
          err instanceof Error ? err.message : 'Please try again in a moment.',
        variant: 'error',
      });
    } finally {
      setInitiatingPay(false);
    }
  };

  const handleCompleteDemoPayment = async () => {
    setCompletingDemo(true);
    try {
      const res = await fetch(
        `/api/public/${encodeURIComponent(invoice.public_token)}/demo-pay`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ method: selectedMethod }),
        }
      );

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not complete demo payment.');
      }

      window.location.assign(
        data.redirectUrl ||
          `/i/${encodeURIComponent(invoice.public_token)}/thanks`
      );
    } catch (err) {
      toast({
        title: 'Demo payment failed',
        description:
          err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
      setCompletingDemo(false);
    }
  };

  const amountSizeClass =
    formattedDue.length > 13
      ? 'text-[30px] sm:text-[32px] xl:text-[34px]'
      : formattedDue.length > 10
        ? 'text-[34px] sm:text-[36px] xl:text-[38px]'
        : 'text-[40px] sm:text-[44px] xl:text-[48px]';

  const discountLabel =
    invoice.discount_type === 'percent' && invoice.discount_value > 0
      ? `${copy.discount} (${formatPercent(invoice.discount_value / 1000, locale)}%)`
      : copy.discount;

  return (
    <div className="min-h-screen bg-[#fafafb] text-[#17191c] pb-28 lg:pb-16">
      {/* Minimal Business Header */}
      <header className="steep-no-print border-b border-[#ececec] bg-[#fafafb]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoSrc}
                alt={biz.name ? `${biz.name} logo` : 'Business logo'}
                className="h-9 w-9 shrink-0 rounded-[12px] border border-[#ececec] object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="font-serif-display inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#17191c] text-[18px] text-white"
              >
                {biz.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="truncate text-[16px] font-[450] text-[#17191c]">
              {biz.name}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="tabular-nums hidden text-[14px] text-[#777b86] sm:inline">
              {invoice.number}
            </span>
            <Button
              variant="subtle"
              size="sm"
              onClick={handleCopyLink}
              leftIcon={
                copiedLink ? (
                  <Check
                    className="steep-check-pop h-3.5 w-3.5"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                ) : (
                  <Link2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                )
              }
              className="hidden sm:inline-flex"
            >
              {copiedLink ? copy.linkCopied : copy.copyLink}
            </Button>
            {(isPaid || isVoid || invoice.status === 'partially_paid') && (
              <StatusBadge
                status={displayStatus}
                label={copy.statusLabels[displayStatus]}
              />
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-[1200px] px-5 pt-8 focus:outline-none sm:px-8 sm:pt-12"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Centered Elevated White A4 Invoice Document */}
          <div className="lg:col-span-8">
            <article className="steep-print-document steep-invoice-sheet relative overflow-hidden rounded-[20px] bg-white p-6 shadow-[var(--shadow-subtle-3)] sm:p-12">
              {/* Document Header */}
              <div className="flex flex-col justify-between gap-6 border-b border-[#ececec] pb-8 sm:flex-row sm:items-start">
                <div className="max-w-[360px] space-y-1">
                  <h2 className="font-serif-display text-[26px] font-normal leading-[1.2] text-[#17191c]">
                    {biz.name}
                  </h2>
                  {biz.legal_name && biz.legal_name !== biz.name && (
                    <p className="text-[14px] text-[#777b86]">
                      {biz.legal_name}
                    </p>
                  )}
                  {biz.address && (
                    <p className="whitespace-pre-line text-[14px] leading-[1.5] text-[#777b86]">
                      {biz.address}
                    </p>
                  )}
                  {biz.email && (
                    <p className="text-[14px] text-[#777b86]">{biz.email}</p>
                  )}
                  {biz.phone && (
                    <p className="text-[14px] text-[#777b86]">{biz.phone}</p>
                  )}
                  {biz.npwp && (
                    <p className="tabular-nums text-[13px] text-[#6b6f7a]">
                      {copy.npwp}: {biz.npwp}
                    </p>
                  )}
                </div>

                <div className="flex items-start justify-between gap-5 sm:justify-end shrink-0">
                  {isPaid && (
                    <div
                      role="status"
                      aria-label={copy.paidStamp}
                      className="steep-paid-stamp pointer-events-none mt-1 inline-flex items-center justify-center -rotate-6 rounded-[10px] border-[1.5px] border-[#15803d] bg-[#f0fdf4] px-3.5 py-1.5 text-[#15803d]"
                    >
                      <span className="font-serif-display text-[22px] leading-none tracking-[0.04em]">
                        {copy.paidStamp}
                      </span>
                    </div>
                  )}
                  {isVoid && (
                    <div
                      role="status"
                      aria-label={copy.voidStamp}
                      className="pointer-events-none mt-1 inline-flex items-center justify-center -rotate-6 rounded-[10px] border-[1.5px] border-[#a3a6af] px-3.5 py-1.5 text-[#a3a6af]"
                    >
                      <span className="font-serif-display text-[22px] leading-none tracking-[0.04em]">
                        {copy.voidStamp}
                      </span>
                    </div>
                  )}

                  <div className="sm:text-right">
                    <h1 className="font-serif-display text-[36px] font-normal leading-[1.15] tracking-[-0.66px] text-[#17191c] sm:text-[44px]">
                      {copy.invoice}
                    </h1>
                    <p className="tabular-nums mt-1.5 text-[14px] text-[#979799]">
                      {invoice.number}
                    </p>
                  </div>
                </div>
              </div>

              {/* Meta Grid */}
              <div className="grid grid-cols-1 gap-6 py-8 sm:grid-cols-12">
                <div className="sm:col-span-5 space-y-1">
                  <p className="text-[13px] text-[#979799]">{copy.billedTo}</p>
                  <p className="text-[16px] font-[450] text-[#17191c]">
                    {client.company || client.name}
                  </p>
                  {client.company && client.name !== client.company && (
                    <p className="text-[14px] text-[#777b86]">{client.name}</p>
                  )}
                  {client.address && (
                    <p className="whitespace-pre-line text-[14px] leading-[1.5] text-[#777b86]">
                      {client.address}
                    </p>
                  )}
                  {client.email && (
                    <p className="text-[14px] text-[#777b86]">{client.email}</p>
                  )}
                  {client.npwp && (
                    <p className="tabular-nums text-[13px] text-[#6b6f7a]">
                      {copy.npwp}: {client.npwp}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 sm:col-span-7 sm:grid-cols-3 sm:text-right">
                  <div>
                    <p className="text-[13px] text-[#979799]">
                      {copy.issueDate}
                    </p>
                    <p className="tabular-nums mt-1 whitespace-nowrap text-[15px] text-[#17191c]">
                      {formatDisplayDate(invoice.issue_date, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#979799]">{copy.dueDate}</p>
                    <p className="tabular-nums mt-1 whitespace-nowrap text-[15px] text-[#17191c]">
                      {formatDisplayDate(invoice.due_date, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#979799]">
                      {copy.currency}
                    </p>
                    <p className="mt-1 text-[15px] text-[#17191c]">
                      {invoice.currency}
                    </p>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-y border-[#ececec] text-[13px] text-[#979799]">
                      <th className="py-3 pr-4 font-normal">
                        {copy.description}
                      </th>
                      <th className="py-3 px-3 text-right font-normal">
                        {copy.qty}
                      </th>
                      <th className="py-3 px-3 text-right font-normal">
                        {copy.unitPrice}
                      </th>
                      <th className="py-3 pl-3 text-right font-normal">
                        {copy.amount}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ececec]">
                    {[...invoice.items]
                      .sort((a, b) => a.position - b.position)
                      .map((item) => (
                        <tr key={item.id}>
                          <td className="py-4 pr-4 align-top">
                            <p className="text-[15px] leading-[1.4] text-[#17191c]">
                              {item.description}
                            </p>
                            {item.unit && (
                              <p className="mt-0.5 text-[13px] text-[#777b86]">
                                {item.unit}
                              </p>
                            )}
                          </td>
                          <td className="tabular-nums py-4 px-3 text-right align-top text-[15px] text-[#17191c]">
                            {formatQty(item.quantity, locale)}
                          </td>
                          <td className="tabular-nums py-4 px-3 text-right align-top text-[15px] text-[#777b86]">
                            {formatMoney(
                              item.unit_price,
                              invoice.currency,
                              locale
                            )}
                          </td>
                          <td className="tabular-nums py-4 pl-3 text-right align-top text-[15px] font-[450] text-[#17191c]">
                            {formatMoney(item.amount, invoice.currency, locale)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Block */}
              <div className="mt-8 flex justify-end">
                <div className="w-full max-w-[320px] space-y-2.5 text-[15px]">
                  <div className="flex items-center justify-between text-[#777b86]">
                    <span>{copy.subtotal}</span>
                    <span className="tabular-nums text-[#17191c]">
                      {formatMoney(invoice.subtotal, invoice.currency, locale)}
                    </span>
                  </div>

                  {invoice.discount_total > 0 && (
                    <div className="flex items-center justify-between text-[#777b86]">
                      <span>{discountLabel}</span>
                      <span className="tabular-nums text-[#17191c]">
                        −
                        {formatMoney(
                          invoice.discount_total,
                          invoice.currency,
                          locale
                        )}
                      </span>
                    </div>
                  )}

                  {invoice.taxes.map((tax) => (
                    <div
                      key={tax.id}
                      className="flex items-center justify-between text-[#777b86]"
                    >
                      <span>
                        {tax.name} ({tax.rate}%)
                      </span>
                      <span className="tabular-nums text-[#17191c]">
                        {tax.is_withholding ? '−' : '+'}
                        {formatMoney(tax.amount, invoice.currency, locale)}
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between border-t border-[#ececec] pt-3 text-[16px] font-[480] text-[#17191c]">
                    <span>{copy.total}</span>
                    <span className="tabular-nums">{formattedTotal}</span>
                  </div>

                  {invoice.amount_paid > 0 && (
                    <div className="flex items-center justify-between text-[#777b86]">
                      <span>{copy.amountPaid}</span>
                      <span className="tabular-nums text-[#17191c]">
                        −
                        {formatMoney(
                          invoice.amount_paid,
                          invoice.currency,
                          locale
                        )}
                      </span>
                    </div>
                  )}

                  {/* Single Blush Peach accent on the public invoice page */}
                  <div className="mt-3 flex items-center justify-between rounded-[16px] bg-[#fbe1d1] px-4 py-3.5 text-[#5d2a1a]">
                    <span className="text-[14px] font-[450]">
                      {copy.amountDue}
                    </span>
                    <span className="tabular-nums text-[20px] font-[500]">
                      {formattedDue}
                    </span>
                  </div>
                </div>
              </div>

              {/* Document Footer: Bank Details, Notes & Terms */}
              {(biz.bank || invoice.notes || invoice.terms) && (
                <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#ececec] pt-8 sm:grid-cols-2">
                  {biz.bank && (
                    <div className="space-y-1">
                      <p className="text-[13px] text-[#979799]">
                        {copy.bankDetails}
                      </p>
                      <p className="text-[15px] font-[450] text-[#17191c]">
                        {biz.bank.bank_name}
                      </p>
                      <p className="text-[14px] text-[#777b86]">
                        {copy.accountName}: {biz.bank.account_name}
                      </p>
                      <p className="tabular-nums text-[14px] text-[#777b86]">
                        {copy.accountNumber}: {biz.bank.account_number}
                      </p>
                    </div>
                  )}

                  {(invoice.notes || invoice.terms) && (
                    <div className="space-y-4">
                      {invoice.notes && (
                        <div>
                          <p className="text-[13px] text-[#979799]">
                            {copy.notes}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-[14px] leading-[1.5] text-[#777b86]">
                            {invoice.notes}
                          </p>
                        </div>
                      )}
                      {invoice.terms && (
                        <div>
                          <p className="text-[13px] text-[#979799]">
                            {copy.terms}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-[14px] leading-[1.5] text-[#777b86]">
                            {invoice.terms}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </article>
          </div>

          {/* Right Rail (Desktop Sticky) */}
          <aside className="steep-no-print space-y-5 lg:col-span-4 lg:sticky lg:top-8">
            {isPaid ? (
              <Card variant="artifact" padding="lg" className="space-y-5">
                <div className="steep-paid-check steep-check-pop inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#dcfce7] text-[#15803d]">
                  <Check className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="steep-paid-heading font-serif-display text-[36px] font-normal leading-[1.15] tracking-[-0.5px] text-[#15803d]">
                    {copy.paidTitle}
                  </h2>
                  {invoice.paid_at && (
                    <p className="mt-2 text-[15px] text-[#777b86]">
                      {copy.paidOn}{' '}
                      {formatDisplayDate(invoice.paid_at, locale)}
                    </p>
                  )}
                </div>
                <div className="border-t border-[#ececec] pt-4">
                  <p className="text-[13px] text-[#979799]">
                    {copy.amountPaid}
                  </p>
                  <p className="tabular-nums mt-1 text-[24px] font-[480] text-[#17191c]">
                    {formatMoney(
                      invoice.amount_paid || invoice.total,
                      invoice.currency,
                      locale
                    )}
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                  onClick={handlePrintPdfPreview}
                >
                  {copy.downloadPdf}
                </Button>
              </Card>
            ) : isVoid ? (
              <Card variant="artifact" padding="lg" className="space-y-5">
                <div>
                  <h2 className="font-serif-display text-[32px] font-normal leading-[1.2] text-[#17191c]">
                    {copy.voidTitle}
                  </h2>
                  {invoice.void_reason && (
                    <p className="mt-2 text-[15px] text-[#777b86]">
                      {copy.voidReason} {invoice.void_reason}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="md"
                  className="w-full"
                  leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                  onClick={handlePrintPdfPreview}
                >
                  {copy.downloadPdf}
                </Button>
              </Card>
            ) : (
              <>
                <Card variant="artifact" padding="lg" className="space-y-6">
                  <div>
                    <p className="text-[14px] text-[#979799]">
                      {copy.amountDue}
                    </p>
                    <p
                      className={`font-serif-display tabular-nums mt-2 font-normal leading-[1.1] tracking-[-0.96px] text-[#17191c] break-words ${amountSizeClass}`}
                    >
                      {formattedDue}
                    </p>
                    <p className="tabular-nums mt-2 text-[14px] text-[#777b86]">
                      {copy.dueDate} {formatDisplayDate(invoice.due_date, locale)}
                      {displayStatus === 'overdue' && (
                        <span className="ml-2 text-[#17191c] font-[450]">
                          · {copy.overdueNote}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Primary + Secondary Pill Pair */}
                  <div className="flex flex-col gap-3">
                    {canPayOnline && (
                      <Button
                        variant="primary"
                        size="lg"
                        loading={initiatingPay}
                        onClick={handlePayNow}
                        className="w-full"
                      >
                        {copy.payNow}
                      </Button>
                    )}

                    <Button
                      variant={canPayOnline ? 'ghost' : 'primary'}
                      size="md"
                      className="w-full"
                      leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                      onClick={handlePrintPdfPreview}
                    >
                      {copy.downloadPdf}
                    </Button>

                    <Button
                      variant="ghost"
                      size="md"
                      className="w-full"
                      leftIcon={
                        copiedLink ? (
                          <Check
                            className="steep-check-pop h-4 w-4"
                            strokeWidth={1.85}
                            aria-hidden="true"
                          />
                        ) : (
                          <Link2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        )
                      }
                      onClick={handleCopyLink}
                    >
                      {copiedLink ? copy.linkCopied : copy.copyLink}
                    </Button>
                  </div>

                  {/* Grayscale Payment Methods */}
                  {canPayOnline ? (
                    <div className="border-t border-[#ececec] pt-4">
                      <p className="text-[12px] text-[#979799]">
                        {copy.acceptedMethods}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {PAYMENT_METHOD_LABELS.map((method) => (
                          <span
                            key={method}
                            className="inline-flex h-7 items-center rounded-full bg-[#f2f2f3] px-2.5 text-[12px] font-[450] text-[#6b6f7a]"
                          >
                            {method}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="border-t border-[#ececec] pt-4 text-[13px] leading-[1.5] text-[#6b6f7a]">
                      {biz.bank
                        ? copy.onlineDisabledNote
                        : copy.onlineDisabledNoBankNote}
                    </p>
                  )}
                </Card>

                {/* Direct Bank Transfer Card */}
                {biz.bank && (
                  <Card variant="neutral" padding="md" className="space-y-3">
                    <p className="text-[13px] text-[#979799]">
                      {copy.bankTransfer}
                    </p>
                    <div className="space-y-0.5">
                      <p className="text-[16px] font-[480] text-[#17191c]">
                        {biz.bank.bank_name}
                      </p>
                      <p className="tabular-nums text-[16px] text-[#17191c]">
                        {biz.bank.account_number}
                      </p>
                      <p className="text-[14px] text-[#6b6f7a]">
                        {biz.bank.account_name}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={
                        copiedBank ? (
                          <Check
                            className="steep-check-pop h-3.5 w-3.5"
                            strokeWidth={1.85}
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                        )
                      }
                      onClick={handleCopyAccount}
                    >
                      {copiedBank ? copy.copied : copy.copyNumber}
                    </Button>
                  </Card>
                )}

                {/* Tasteful Guest Invoice Creator CTA */}
                {isGuestInvoice && (
                  <Card variant="neutral" padding="md" className="space-y-2">
                    <p className="text-[13px] text-[#6b6f7a]">
                      {copy.createOwnTitle}
                    </p>
                    <Link
                      href={createHref}
                      className="inline-flex items-center gap-1.5 text-[14px] font-[450] text-[#17191c] underline-offset-4 hover:underline"
                    >
                      <span>{copy.createOwnCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                    </Link>
                  </Card>
                )}
              </>
            )}
          </aside>
        </div>

        {/* Minimal Tagihin Footer */}
        <footer className="steep-no-print mt-14 flex flex-col items-center justify-center gap-2 text-center text-[14px] text-[#777b86]">
          <div className="flex items-center justify-center gap-2">
            <span>{copy.poweredBy}</span>
            <Link
              href="/"
              aria-label="Tagihin home"
              className="inline-flex items-center hover:opacity-75 transition-opacity"
            >
              <Logo size="sm" />
            </Link>
          </div>
          {isGuestInvoice && (
            <Link
              href={createHref}
              className="inline-flex items-center gap-1 text-[13.5px] font-[450] text-[#17191c] underline-offset-4 hover:underline"
            >
              <span>{copy.createOwnCta}</span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </footer>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      {!isPaid && !isVoid && (
        <div className="steep-no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#ececec] bg-white/95 px-5 py-3.5 backdrop-blur-sm lg:hidden">
          <div className="mx-auto flex max-w-[600px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] text-[#979799]">{copy.amountDue}</p>
              <p className="tabular-nums truncate text-[18px] font-[500] text-[#17191c]">
                {formattedDue}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant={canPayOnline ? 'ghost' : 'primary'}
                size="sm"
                aria-label={copy.downloadPdf}
                leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                onClick={handlePrintPdfPreview}
              >
                PDF
              </Button>
              {canPayOnline && (
                <Button
                  variant="primary"
                  size="sm"
                  loading={initiatingPay}
                  onClick={handlePayNow}
                >
                  {copy.payNow}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Simulated Demo Checkout Modal */}
      <Modal
        open={demoModalOpen}
        onOpenChange={(open) => {
          if (!completingDemo) setDemoModalOpen(open);
        }}
        title={copy.demoTitle}
        description={copy.demoSubtitle}
        footer={
          <>
            <Button
              variant="ghost"
              size="md"
              disabled={completingDemo}
              onClick={() => setDemoModalOpen(false)}
            >
              {copy.cancel}
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={completingDemo}
              onClick={handleCompleteDemoPayment}
            >
              {copy.demoComplete}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Amount Summary */}
          <div className="flex items-center justify-between rounded-[16px] bg-[#f2f2f3] px-4 py-3.5">
            <div>
              <p className="tabular-nums text-[13px] text-[#6b6f7a]">
                {invoice.number}
              </p>
              <p className="tabular-nums mt-0.5 text-[22px] font-[480] text-[#17191c]">
                {formatMoney(
                  demoSession?.amount ?? invoice.amount_due,
                  demoSession?.currency ?? invoice.currency,
                  locale
                )}
              </p>
            </div>
            <Badge variant="outline">
              {demoSession?.provider === 'stripe'
                ? 'Stripe Sandbox'
                : 'Xendit Sandbox'}
            </Badge>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2.5">
            <p className="text-[14px] font-[450] text-[#17191c]">
              {copy.demoSelectMethod}
            </p>
            <div className="space-y-2">
              {demoMethods.map((opt) => {
                const Icon = opt.icon;
                const active = selectedMethod === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedMethod(opt.value)}
                    className={`flex w-full items-start gap-3 rounded-[16px] border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#17191c] bg-[#fafafb]'
                        : 'border-[#ececec] bg-white hover:bg-[#fafafb]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        active
                          ? 'bg-[#17191c] text-white'
                          : 'bg-[#f2f2f3] text-[#17191c]'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-[450] text-[#17191c]">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#6b6f7a]">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
