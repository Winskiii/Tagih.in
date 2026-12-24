'use client';

import * as React from 'react';
import { MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import {
  deleteDraftInvoiceAction,
  regeneratePublicTokenAction,
  sendInvoiceAction,
  sendReminderAction,
  voidInvoiceAction,
} from '@/app/actions/invoices';
import {
  deletePaymentAction,
  recordManualPaymentAction,
} from '@/app/actions/payments';
import { formatMoney, fromMinorUnits, getCurrencyExponent, toMinorUnits } from '@/lib/money';
import { getTodayJakarta } from '@/lib/totals';
import { buildWhatsAppInvoiceUrl } from '@/lib/whatsapp';
import type {
  InvoiceWithRelations,
  Locale,
  Payment,
  PaymentMethod,
} from '@/lib/types';

function formatShortDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

// ---------------------------------------------------------------------------
// 1. Send Invoice / Send Reminder Dialog
// ---------------------------------------------------------------------------

export interface SendInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: InvoiceWithRelations;
  mode?: 'send' | 'reminder';
  onSent?: (updated: InvoiceWithRelations) => void;
}

export function SendInvoiceDialog({
  open,
  onOpenChange,
  invoice,
  mode = 'send',
  onSent,
}: SendInvoiceDialogProps) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { toast } = useToast();

  const docLocale: Locale = invoice.locale === 'id' ? 'id' : 'en';
  const isReminder = mode === 'reminder';

  const defaultSubject = React.useMemo(() => {
    if (isReminder) {
      return docLocale === 'id'
        ? `Pengingat: Invoice ${invoice.number} dari ${invoice.business.name}`
        : `Reminder: Invoice ${invoice.number} from ${invoice.business.name}`;
    }
    return docLocale === 'id'
      ? `Invoice ${invoice.number} dari ${invoice.business.name}`
      : `Invoice ${invoice.number} from ${invoice.business.name}`;
  }, [docLocale, invoice.business.name, invoice.number, isReminder]);

  const defaultMessage = React.useMemo(() => {
    const dueFormatted = formatShortDate(invoice.due_date, docLocale);
    const amountFormatted = formatMoney(
      invoice.amount_due,
      invoice.currency,
      docLocale,
    );
    if (isReminder) {
      return docLocale === 'id'
        ? `Pengingat ramah bahwa invoice ${invoice.number} sebesar ${amountFormatted} jatuh tempo pada ${dueFormatted}.`
        : `A friendly reminder that invoice ${invoice.number} for ${amountFormatted} was due on ${dueFormatted}.`;
    }
    return docLocale === 'id'
      ? `Terlampir invoice ${invoice.number} sebesar ${amountFormatted} dengan jatuh tempo ${dueFormatted}. Terima kasih atas kerja samanya.`
      : `Please find attached invoice ${invoice.number} for ${amountFormatted}, due on ${dueFormatted}. Thank you for your business.`;
  }, [docLocale, invoice.amount_due, invoice.currency, invoice.due_date, invoice.number, isReminder]);

  const [toEmail, setToEmail] = React.useState('');
  const [ccInput, setCcInput] = React.useState('');
  const [subject, setSubject] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [attachPdf, setAttachPdf] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [origin, setOrigin] = React.useState('');

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const whatsappUrl = React.useMemo(() => {
    if (!invoice.public_token) return null;
    const base = (
      origin ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://tagihin-wjs.vercel.app'
    ).replace(/\/+$/, '');
    const publicUrl = `${base}/i/${invoice.public_token}`;
    return buildWhatsAppInvoiceUrl(invoice, publicUrl, { isReminder });
  }, [invoice, isReminder, origin]);

  React.useEffect(() => {
    if (!open) return;
    setToEmail(invoice.client.email ?? '');
    setCcInput((invoice.client.cc_emails ?? []).join(', '));
    setSubject(defaultSubject);
    setMessage(defaultMessage);
    setAttachPdf(true);
    setError(null);
  }, [open, invoice.client.email, invoice.client.cc_emails, defaultSubject, defaultMessage]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!toEmail.trim()) {
      setError('Recipient email is required.');
      return;
    }

    const ccEmails = ccInput
      .split(/[,;\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const payload = {
        to_email: toEmail.trim(),
        cc_emails: ccEmails,
        subject: subject.trim(),
        message: message.trim() || null,
        attach_pdf: attachPdf,
        is_reminder: isReminder,
      };

      const res = isReminder
        ? await sendReminderAction(invoice.id, payload)
        : await sendInvoiceAction(invoice.id, payload);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      const publicUrl = `${window.location.origin}/i/${res.data.invoice.public_token}`;
      toast({
        variant: 'success',
        title: isReminder
          ? `Reminder sent to ${toEmail.trim()}`
          : `Sent to ${toEmail.trim()}`,
        description: res.data.demo
          ? 'Demo delivery recorded (connect Resend API key for live emails).'
          : undefined,
        actionLabel: td('copyLink'),
        onAction: () => {
          void navigator.clipboard?.writeText(publicUrl);
        },
      });
      onSent?.(res.data.invoice);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isReminder ? td('sendReminder') : td('send')}
      description={`${invoice.number} · ${formatMoney(invoice.amount_due, invoice.currency, docLocale)}`}
      className="max-w-[560px]"
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            type="submit"
            form="send-invoice-form"
            variant="primary"
            loading={submitting}
          >
            {isReminder ? td('sendReminder') : td('send')}
          </Button>
        </>
      }
    >
      <form id="send-invoice-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3.5 py-2.5 text-[14px] text-[#5d2a1a]"
          >
            {error}
          </div>
        )}

        <Input
          type="email"
          label="To *"
          placeholder="finance@client.co.id"
          value={toEmail}
          onChange={(e) => setToEmail(e.target.value)}
          required
        />

        <Input
          label="CC"
          placeholder="Optional, comma-separated"
          value={ccInput}
          onChange={(e) => setCcInput(e.target.value)}
        />

        <Input
          label="Subject *"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
        />

        <Textarea
          label="Message"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <label className="flex cursor-pointer items-center gap-3 rounded-[16px] bg-[#f2f2f3] px-4 py-3 text-[14px] text-[#17191c]">
          <input
            type="checkbox"
            checked={attachPdf}
            onChange={(e) => setAttachPdf(e.target.checked)}
            className="h-4 w-4 rounded accent-[#17191c]"
          />
          <span>Attach A4 PDF copy of {invoice.number}</span>
        </label>

        {whatsappUrl && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ececec] pt-3 text-[13px] text-[#777b86]">
            <span>
              {docLocale === 'id'
                ? 'Klien lebih nyaman lewat chat?'
                : 'Client prefers chat?'}
            </span>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-[450] text-[#17191c] transition-colors hover:underline underline-offset-4"
            >
              <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
              {docLocale === 'id'
                ? 'Atau kirim via WhatsApp →'
                : 'Or share via WhatsApp →'}
            </a>
          </div>
        )}
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 2. Record Manual Payment Dialog
// ---------------------------------------------------------------------------

export interface RecordPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: InvoiceWithRelations;
  onRecorded?: () => void;
}

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'qris', label: 'QRIS' },
  { value: 'virtual_account', label: 'Virtual account' },
  { value: 'ewallet', label: 'E-wallet' },
  { value: 'card', label: 'Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'other', label: 'Other' },
];

export function RecordPaymentDialog({
  open,
  onOpenChange,
  invoice,
  onRecorded,
}: RecordPaymentDialogProps) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { toast } = useToast();

  const exponent = getCurrencyExponent(invoice.currency);
  const todayJakarta = React.useMemo(() => getTodayJakarta(), []);

  const [amountMajor, setAmountMajor] = React.useState('');
  const [paidAt, setPaidAt] = React.useState(todayJakarta);
  const [method, setMethod] = React.useState<PaymentMethod>('bank_transfer');
  const [reference, setReference] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const defaultMajor = fromMinorUnits(invoice.amount_due, invoice.currency);
    setAmountMajor(exponent > 0 ? defaultMajor.toFixed(exponent) : String(defaultMajor));
    setPaidAt(getTodayJakarta());
    setMethod('bank_transfer');
    setReference('');
    setNotes('');
    setError(null);
  }, [open, invoice.amount_due, invoice.currency, exponent]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedNum = Number(amountMajor);
    if (!Number.isFinite(parsedNum) || parsedNum <= 0) {
      setError('Enter a payment amount greater than zero.');
      return;
    }

    const minorAmount = toMinorUnits(parsedNum, invoice.currency);
    if (minorAmount <= 0) {
      setError('Enter a payment amount greater than zero.');
      return;
    }
    if (minorAmount > invoice.amount_due) {
      setError(
        `Amount cannot exceed the balance due (${formatMoney(invoice.amount_due, invoice.currency, 'en')}).`,
      );
      return;
    }
    if (paidAt > todayJakarta) {
      setError('Payment date cannot be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await recordManualPaymentAction({
        invoice_id: invoice.id,
        amount: minorAmount,
        method,
        paid_at: paidAt ? `${paidAt}T12:00:00+07:00` : undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      toast({
        variant: 'success',
        title: 'Payment recorded',
        description: formatMoney(minorAmount, invoice.currency, 'en'),
      });
      onRecorded?.();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={td('recordPayment')}
      description={`Balance due: ${formatMoney(invoice.amount_due, invoice.currency, 'en')}`}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            type="submit"
            form="record-payment-form"
            variant="primary"
            loading={submitting}
          >
            {td('recordPayment')}
          </Button>
        </>
      }
    >
      <form id="record-payment-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3.5 py-2.5 text-[14px] text-[#5d2a1a]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            type="number"
            step={exponent > 0 ? '0.01' : '1'}
            min={exponent > 0 ? '0.01' : '1'}
            label={`Amount (${invoice.currency}) *`}
            value={amountMajor}
            onChange={(e) => setAmountMajor(e.target.value)}
            className="tabular-nums"
            required
          />
          <Input
            type="date"
            label="Payment date *"
            max={todayJakarta}
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            required
          />
        </div>

        <Select
          label="Payment method"
          value={method}
          onChange={(e) => setMethod(e.target.value as PaymentMethod)}
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>

        <Input
          label="Reference"
          placeholder="BCA transfer ref / receipt number"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />

        <Textarea
          label="Notes"
          rows={2}
          placeholder="Optional internal note…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 3. Void Invoice Dialog
// ---------------------------------------------------------------------------

export interface VoidInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: InvoiceWithRelations;
  onVoided?: (updated: InvoiceWithRelations) => void;
}

export function VoidInvoiceDialog({
  open,
  onOpenChange,
  invoice,
  onVoided,
}: VoidInvoiceDialogProps) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { toast } = useToast();

  const [reason, setReason] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setReason('');
    setError(null);
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!reason.trim()) {
      setError('Please provide a reason for voiding this invoice.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await voidInvoiceAction(invoice.id, {
        reason: reason.trim(),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      toast({
        variant: 'success',
        title: `Invoice ${invoice.number} voided`,
      });
      onVoided?.(res.data);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={td('voidInvoice')}
      description={`Voiding ${invoice.number} keeps the invoice number for your records, cancels active payment links, and prevents further payment.`}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            type="submit"
            form="void-invoice-form"
            variant="danger"
            loading={submitting}
          >
            {td('voidInvoice')}
          </Button>
        </>
      }
    >
      <form id="void-invoice-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3.5 py-2.5 text-[14px] text-[#5d2a1a]"
          >
            {error}
          </div>
        )}
        <Textarea
          label="Reason *"
          rows={3}
          placeholder="e.g. Project scope changed; re-issued under new invoice."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          autoFocus
        />
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 4. Regenerate Public Link Dialog
// ---------------------------------------------------------------------------

export interface RegenerateLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: InvoiceWithRelations;
  onRegenerated?: (updated: InvoiceWithRelations) => void;
}

export function RegenerateLinkDialog({
  open,
  onOpenChange,
  invoice,
  onRegenerated,
}: RegenerateLinkDialogProps) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { toast } = useToast();
  const [submitting, setSubmitting] = React.useState(false);

  async function handleConfirm() {
    setSubmitting(true);
    try {
      const res = await regeneratePublicTokenAction(invoice.id);
      if (!res.ok) {
        toast({ variant: 'error', title: res.error });
        return;
      }
      toast({
        variant: 'success',
        title: 'Public link regenerated',
        description: 'The previous link has been invalidated.',
      });
      onRegenerated?.(res.data);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={td('regenerateLink')}
      description="Generating a new shareable link immediately disables the previous URL. Anyone holding the old link will see a 404 page."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirm}
            loading={submitting}
          >
            {td('regenerateLink')}
          </Button>
        </>
      }
    >
      <p className="text-[14px] leading-[1.5] text-[#777b86]">
        You can share the refreshed link directly from this page or resend the
        invoice email afterwards.
      </p>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 5. Delete Draft Dialog
// ---------------------------------------------------------------------------

export interface DeleteDraftDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: InvoiceWithRelations;
  onDeleted?: () => void;
}

export function DeleteDraftDialog({
  open,
  onOpenChange,
  invoice,
  onDeleted,
}: DeleteDraftDialogProps) {
  const tc = useTranslations('common');
  const { toast } = useToast();
  const [submitting, setSubmitting] = React.useState(false);

  async function handleDelete() {
    setSubmitting(true);
    try {
      const res = await deleteDraftInvoiceAction(invoice.id);
      if (!res.ok) {
        toast({ variant: 'error', title: res.error });
        return;
      }
      toast({
        variant: 'success',
        title: `Draft ${invoice.number} deleted`,
      });
      onDeleted?.();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Delete draft"
      description={`Permanently delete draft ${invoice.number}? This cannot be undone.`}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            loading={submitting}
          >
            {tc('delete')}
          </Button>
        </>
      }
    >
      <p className="text-[14px] text-[#777b86]">
        Only unsent draft invoices can be deleted.
      </p>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 6. Delete Payment Dialog
// ---------------------------------------------------------------------------

export interface DeletePaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: string;
  payment: Payment | null;
  onDeleted?: () => void;
}

export function DeletePaymentDialog({
  open,
  onOpenChange,
  invoiceId,
  payment,
  onDeleted,
}: DeletePaymentDialogProps) {
  const tc = useTranslations('common');
  const { toast } = useToast();
  const [submitting, setSubmitting] = React.useState(false);

  if (!payment) return null;

  async function handleConfirm() {
    if (!payment) return;
    setSubmitting(true);
    try {
      const res = await deletePaymentAction({
        payment_id: payment.id,
        invoice_id: invoiceId,
      });
      if (!res.ok) {
        toast({ variant: 'error', title: res.error });
        return;
      }
      toast({
        variant: 'success',
        title: 'Payment removed',
      });
      onDeleted?.();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Remove payment"
      description="Removing this payment will recalculate the invoice balance and status."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirm}
            loading={submitting}
          >
            {tc('delete')}
          </Button>
        </>
      }
    >
      <div className="rounded-[16px] bg-[#f2f2f3] px-4 py-3 text-[14px]">
        <p className="font-[480] text-[#17191c] tabular-nums">
          {formatMoney(payment.amount, payment.currency, 'en')}
        </p>
        <p className="mt-0.5 text-[#777b86]">
          {payment.method.replace(/_/g, ' ')}
          {payment.reference ? ` · ${payment.reference}` : ''}
        </p>
      </div>
    </Modal>
  );
}
