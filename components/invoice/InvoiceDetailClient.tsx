'use client';

import * as React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  ArrowLeft,
  Ban,
  Bell,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Files,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import ParticleButton from '@/components/kokonutui/particle-button';
import {
  Badge,
  Button,
  Card,
  StatusBadge,
  buttonStyles,
  useToast,
} from '@/components/ui';
import { InvoiceDocument } from '@/components/invoice/InvoiceDocument';
import {
  DeleteDraftDialog,
  DeletePaymentDialog,
  RecordPaymentDialog,
  RegenerateLinkDialog,
  SendInvoiceDialog,
  VoidInvoiceDialog,
} from '@/components/invoice/InvoiceDialogs';
import {
  duplicateInvoiceAction,
  markInvoiceSentOnlyAction,
} from '@/app/actions/invoices';
import { formatMoney } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import { buildWhatsAppInvoiceUrl } from '@/lib/whatsapp';
import type {
  InvoiceEvent,
  InvoiceWithRelations,
  Locale,
  Payment,
} from '@/lib/types';

export interface InvoiceDetailClientProps {
  invoice: InvoiceWithRelations;
}

function formatDate(iso: string, locale: Locale): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function formatDateTime(iso: string, locale: Locale): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

function formatEventLabel(event: InvoiceEvent, currency: InvoiceWithRelations['currency'], locale: Locale): string {
  const meta = event.metadata ?? {};
  switch (event.type) {
    case 'created':
      return 'Invoice created';
    case 'updated':
      return 'Invoice updated';
    case 'sent':
      return meta.to ? `Sent to ${String(meta.to)}` : 'Invoice sent';
    case 'reminder_sent':
      return meta.to ? `Reminder sent to ${String(meta.to)}` : 'Reminder sent';
    case 'viewed':
      return 'Viewed by client';
    case 'payment_recorded': {
      const amt = typeof meta.amount === 'number' ? meta.amount : null;
      return amt !== null
        ? `Payment recorded (${formatMoney(amt, currency, locale)})`
        : 'Payment recorded';
    }
    case 'payment_deleted':
      return 'Payment removed';
    case 'paid':
      return 'Marked paid in full';
    case 'overdue':
      return 'Marked overdue';
    case 'voided':
      return meta.reason
        ? `Voided — ${String(meta.reason)}`
        : 'Invoice voided';
    case 'link_regenerated':
      return 'Public link regenerated';
    case 'duplicated':
      return meta.from_number
        ? `Duplicated from ${String(meta.from_number)}`
        : 'Duplicated invoice';
    default:
      return event.type;
  }
}

export function InvoiceDetailClient({ invoice }: InvoiceDetailClientProps) {
  const t = useTranslations('invoices');
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const locale = (useLocale() === 'id' ? 'id' : 'en') as Locale;
  const router = useRouter();
  const { toast } = useToast();

  const [sendMode, setSendMode] = React.useState<'send' | 'reminder'>('send');
  const [sendOpen, setSendOpen] = React.useState(false);
  const [paymentOpen, setPaymentOpen] = React.useState(false);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [regenOpen, setRegenOpen] = React.useState(false);
  const [deleteDraftOpen, setDeleteDraftOpen] = React.useState(false);
  const [paymentToDelete, setPaymentToDelete] = React.useState<Payment | null>(
    null,
  );
  const [duplicating, setDuplicating] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [downloadingDirectPdf, setDownloadingDirectPdf] = React.useState(false);
  const [origin, setOrigin] = React.useState('');

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const displayStatus = getDisplayStatus(invoice);
  const isDraft = invoice.status === 'draft';
  const isPaid = invoice.status === 'paid';
  const isVoid = invoice.status === 'void';
  const canEdit = !isPaid && !isVoid;
  const canRecordPayment = !isVoid && !isPaid && invoice.amount_due > 0;
  const canVoid = !isVoid && !isPaid && invoice.amount_paid === 0;

  const whatsappUrl = React.useMemo(() => {
    const base = (
      origin ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://tagihin-wjs.vercel.app'
    ).replace(/\/+$/, '');
    const publicUrl = `${base}/i/${invoice.public_token}`;
    return buildWhatsAppInvoiceUrl(invoice, publicUrl, {
      isReminder: displayStatus === 'overdue',
    });
  }, [displayStatus, invoice, origin]);

  async function handleCopyLink() {
    let token = invoice.public_token;

    if (isDraft) {
      const res = await markInvoiceSentOnlyAction(invoice.id);
      if (!res.ok) {
        toast({ variant: 'error', title: res.error });
        return;
      }
      token = res.data.public_token;
      router.refresh();
    }

    const url = `${window.location.origin}/i/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({
        variant: 'success',
        title: isDraft ? 'Marked as sent · Link copied' : td('copied'),
        description: url,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        variant: 'default',
        title: url,
      });
    }
  }

  async function handleDuplicate() {
    setDuplicating(true);
    try {
      const res = await duplicateInvoiceAction(invoice.id);
      if (!res.ok) {
        toast({ variant: 'error', title: res.error });
        return;
      }
      toast({
        variant: 'success',
        title: `Duplicated as ${res.data.number}`,
      });
      router.push(`/app/invoices/${res.data.id}/edit`);
    } finally {
      setDuplicating(false);
    }
  }

  function buildPdfBaseName() {
    const clientName =
      invoice.client_snapshot?.company ||
      invoice.client_snapshot?.name ||
      invoice.client.company ||
      invoice.client.name ||
      'client';
    const slug = clientName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    const safeNum = invoice.number.replace(/[^a-zA-Z0-9\-_]+/g, '-');
    return `${safeNum}-${slug || 'invoice'}`;
  }

  function handlePrintPdfPreview() {
    const previousTitle = document.title;
    document.title = buildPdfBaseName();
    const restore = () => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    setTimeout(restore, 2000);
  }

  async function handleDirectPdfDownload() {
    setDownloadingDirectPdf(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/pdf`, {
        credentials: 'same-origin',
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/pdf')) {
        const errData = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        toast({
          variant: 'error',
          title: errData?.error || 'Could not generate PDF file',
          description: 'Use Download PDF (Print Preview) to save as PDF.',
        });
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${buildPdfBaseName()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      toast({
        variant: 'error',
        title: 'PDF download failed',
        description: 'Use Download PDF (Print Preview) to save as PDF.',
      });
    } finally {
      setDownloadingDirectPdf(false);
    }
  }

  return (
    <div>
      {/* Back link */}
      <Link
        href="/app/invoices"
        className="steep-no-print inline-flex items-center gap-1.5 text-[14px] text-[#777b86] transition-colors hover:text-[#17191c]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        <span>{t('title')}</span>
      </Link>

      {/* Header */}
      <div className="steep-no-print mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif-display text-[32px] md:text-[44px] leading-[1.2] tracking-[-0.66px] text-[#17191c] tabular-nums">
              {invoice.number}
            </h1>
            <StatusBadge
              status={displayStatus}
              label={t(`status.${displayStatus}`)}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-[#777b86]">
            <Link
              href={`/app/clients/${invoice.client_id}`}
              className="text-[#17191c] hover:underline underline-offset-4"
            >
              {invoice.client.company || invoice.client.name}
            </Link>
            <span>·</span>
            <span className="tabular-nums">
              {td('amountDue')}:{' '}
              <strong className="font-[480] text-[#17191c]">
                {formatMoney(invoice.amount_due, invoice.currency, locale)}
              </strong>
            </span>
            {invoice.last_reminded_at && (
              <>
                <span>·</span>
                <span className="text-[13px] text-[#979799]">
                  {td('lastReminded', {
                    date: formatDate(invoice.last_reminded_at, locale),
                  })}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {!isPaid && !isVoid && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={
                isDraft ? (
                  <Send className="h-4 w-4" strokeWidth={1.6} />
                ) : (
                  <Bell className="h-4 w-4" strokeWidth={1.6} />
                )
              }
              onClick={() => {
                setSendMode(isDraft ? 'send' : 'reminder');
                setSendOpen(true);
              }}
            >
              {isDraft ? td('send') : td('sendReminder')}
            </Button>
          )}

          {canRecordPayment && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<CreditCard className="h-4 w-4" strokeWidth={1.6} />}
              onClick={() => setPaymentOpen(true)}
            >
              {td('recordPayment')}
            </Button>
          )}

          {!isVoid && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (isDraft) {
                  void markInvoiceSentOnlyAction(invoice.id).then((res) => {
                    if (res.ok) router.refresh();
                  });
                }
              }}
              className={buttonStyles({ variant: 'ghost', size: 'sm' })}
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
              {td('sendWhatsApp')}
            </a>
          )}

          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Download className="h-4 w-4" strokeWidth={1.6} />}
            onClick={handlePrintPdfPreview}
          >
            {td('downloadPdf')}
          </Button>

          {!isVoid && (
            <ParticleButton
              variant="subtle"
              size="sm"
              leftIcon={<Copy className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
              onClick={handleCopyLink}
              successLabel={td('copied')}
              errorLabel="Copy failed"
            >
              {copied ? td('copied') : td('copyLink')}
            </ParticleButton>
          )}

          {/* Overflow Menu */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button
                variant="icon"
                aria-label="More invoice actions"
                className="border border-[#ececec]"
              >
                <MoreHorizontal className="h-5 w-5" strokeWidth={1.5} />
              </Button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="z-50 w-56 rounded-[20px] bg-white p-2 text-[#17191c] shadow-[var(--shadow-subtle)] focus:outline-none"
              >
                {canEdit && (
                  <DropdownMenu.Item asChild>
                    <Link
                      href={`/app/invoices/${invoice.id}/edit`}
                      className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3]"
                    >
                      <Pencil className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} />
                      {tc('edit')}
                    </Link>
                  </DropdownMenu.Item>
                )}

                {!isDraft && (
                  <DropdownMenu.Item asChild>
                    <a
                      href={`/i/${invoice.public_token}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3]"
                    >
                      <ExternalLink
                        className="h-4 w-4 text-[#777b86]"
                        strokeWidth={1.5}
                      />
                      Open public page
                    </a>
                  </DropdownMenu.Item>
                )}

                <DropdownMenu.Item
                  disabled={duplicating}
                  onSelect={handleDuplicate}
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] cursor-pointer"
                >
                  <Files className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} />
                  {td('duplicate')}
                </DropdownMenu.Item>

                {!isDraft && !isVoid && (
                  <DropdownMenu.Item
                    onSelect={() => setRegenOpen(true)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] cursor-pointer"
                  >
                    <RefreshCw
                      className="h-4 w-4 text-[#777b86]"
                      strokeWidth={1.5}
                    />
                    {td('regenerateLink')}
                  </DropdownMenu.Item>
                )}

                {(canVoid || isDraft) && (
                  <div className="my-1 border-t border-[#ececec]" />
                )}

                {canVoid && (
                  <DropdownMenu.Item
                    onSelect={() => setVoidOpen(true)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#5d2a1a] outline-none hover:bg-[#fbe1d1] cursor-pointer"
                  >
                    <Ban className="h-4 w-4" strokeWidth={1.5} />
                    {td('voidInvoice')}
                  </DropdownMenu.Item>
                )}

                <DropdownMenu.Item
                  disabled={downloadingDirectPdf}
                  onSelect={handleDirectPdfDownload}
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#17191c] outline-none hover:bg-[#f2f2f3] cursor-pointer"
                >
                  <Download className="h-4 w-4 text-[#777b86]" strokeWidth={1.5} />
                  {downloadingDirectPdf ? 'Preparing PDF…' : 'Save .pdf directly'}
                </DropdownMenu.Item>

                {isDraft && (
                  <DropdownMenu.Item
                    onSelect={() => setDeleteDraftOpen(true)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[14px] text-[#5d2a1a] outline-none hover:bg-[#fbe1d1] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    Delete draft
                  </DropdownMenu.Item>
                )}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      {/* Void notice banner if void */}
      {isVoid && invoice.void_reason && (
        <div className="steep-no-print mt-6 rounded-[16px] bg-[#f2f2f3] px-5 py-3.5 text-[14px] text-[#777b86]">
          <span className="font-[450] text-[#17191c]">Void reason:</span>{' '}
          {invoice.void_reason}
        </div>
      )}

      {/* Main 12-Col Layout: Document + Payments & Activity */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="steep-print-document lg:col-span-8">
          <InvoiceDocument invoice={invoice} />
        </div>

        <div className="steep-no-print space-y-6 lg:col-span-4">
          {/* Payments Card */}
          <Card variant="neutral" padding="md">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-[480] text-[#17191c]">
                {td('payments')}
              </h2>
              <span className="text-[13px] text-[#777b86] tabular-nums">
                {formatMoney(invoice.amount_paid, invoice.currency, locale)} /{' '}
                {formatMoney(invoice.total, invoice.currency, locale)}
              </span>
            </div>

            {invoice.payments.length === 0 ? (
              <p className="mt-4 text-[14px] text-[#777b86]">
                {td('noPayments')}
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {invoice.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="rounded-[16px] bg-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[15px] font-[480] text-[#17191c] tabular-nums">
                          {formatMoney(payment.amount, payment.currency, locale)}
                        </p>
                        <p className="mt-0.5 text-[13px] capitalize text-[#777b86]">
                          {payment.method.replace(/_/g, ' ')} ·{' '}
                          {formatDate(payment.paid_at, locale)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="neutral" className="h-6 text-[11px]">
                          {payment.source}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => setPaymentToDelete(payment)}
                          aria-label="Remove payment"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                    {(payment.reference || payment.notes) && (
                      <p className="mt-2 border-t border-[#ececec] pt-2 text-[12px] text-[#777b86]">
                        {payment.reference && (
                          <span className="font-[450] text-[#17191c]">
                            {payment.reference}
                          </span>
                        )}
                        {payment.reference && payment.notes ? ' · ' : ''}
                        {payment.notes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {canRecordPayment && (
              <div className="mt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => setPaymentOpen(true)}
                >
                  {td('recordPayment')}
                </Button>
              </div>
            )}
          </Card>

          {/* Activity Timeline Card */}
          <Card variant="neutral" padding="md">
            <h2 className="text-[16px] font-[480] text-[#17191c]">
              {td('activity')}
            </h2>

            {invoice.events.length === 0 ? (
              <p className="mt-4 text-[14px] text-[#777b86]">
                No activity recorded yet.
              </p>
            ) : (
              <ol className="mt-4 space-y-3.5">
                {invoice.events.map((event) => (
                  <li key={event.id} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#17191c]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-[1.4] text-[#17191c]">
                        {formatEventLabel(event, invoice.currency, locale)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#979799] tabular-nums">
                        {formatDateTime(event.created_at, locale)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>

      {/* Dialogs */}
      <SendInvoiceDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        invoice={invoice}
        mode={sendMode}
        onSent={() => router.refresh()}
      />

      <RecordPaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        invoice={invoice}
        onRecorded={() => router.refresh()}
      />

      <VoidInvoiceDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        invoice={invoice}
        onVoided={() => router.refresh()}
      />

      <RegenerateLinkDialog
        open={regenOpen}
        onOpenChange={setRegenOpen}
        invoice={invoice}
        onRegenerated={() => router.refresh()}
      />

      <DeleteDraftDialog
        open={deleteDraftOpen}
        onOpenChange={setDeleteDraftOpen}
        invoice={invoice}
        onDeleted={() => router.push('/app/invoices')}
      />

      <DeletePaymentDialog
        open={Boolean(paymentToDelete)}
        onOpenChange={(open) => {
          if (!open) setPaymentToDelete(null);
        }}
        invoiceId={invoice.id}
        payment={paymentToDelete}
        onDeleted={() => router.refresh()}
      />
    </div>
  );
}
