'use server';

import { revalidatePath } from 'next/cache';
import {
  createInvoice,
  deleteDraftInvoice,
  duplicateInvoice,
  getInvoiceById,
  markInvoiceSent,
  regeneratePublicToken,
  updateInvoice,
  voidInvoice,
} from '@/lib/data/repository';
import { sendTagihinEmail } from '@/lib/email/send';
import { renderTagihinEmail } from '@/lib/email/templates';
import { getSiteUrl } from '@/lib/env';
import { formatMoney } from '@/lib/money';
import {
  buildInvoicePdfFilename,
  renderInvoicePdfBuffer,
} from '@/lib/pdf/InvoicePdf';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  invoiceInputSchema,
  sendInvoiceSchema,
  voidInvoiceSchema,
  type InvoiceInput,
  type SendInvoiceInput,
  type VoidInvoiceInput,
} from '@/lib/validation/schemas';
import type { InvoiceWithRelations, Locale } from '@/lib/types';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function revalidateInvoicePaths(invoiceId?: string, publicToken?: string) {
  const paths = ['/app/invoices', '/app/dashboard', '/app/clients'];
  if (invoiceId) {
    paths.push(`/app/invoices/${invoiceId}`);
    paths.push(`/app/invoices/${invoiceId}/edit`);
  }
  for (const p of paths) {
    revalidatePath(p);
    revalidatePath(`/id${p}`);
  }
  if (publicToken) {
    revalidatePath(`/i/${publicToken}`);
  }
}

function formatDateForEmail(isoDate: string, locale: Locale): string {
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

export async function createInvoiceAction(
  input: InvoiceInput,
): Promise<ActionResult<InvoiceWithRelations>> {
  const parsed = invoiceInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? 'Please check the invoice details.';
    return { ok: false, error: firstError };
  }

  try {
    const invoice = await createInvoice(parsed.data);
    revalidateInvoicePaths(invoice.id, invoice.public_token);
    return { ok: true, data: invoice };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to create invoice.',
    };
  }
}

export async function updateInvoiceAction(
  id: string,
  input: InvoiceInput,
): Promise<ActionResult<InvoiceWithRelations>> {
  const parsed = invoiceInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? 'Please check the invoice details.';
    return { ok: false, error: firstError };
  }

  try {
    const invoice = await updateInvoice(id, parsed.data);
    revalidateInvoicePaths(invoice.id, invoice.public_token);
    return { ok: true, data: invoice };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to update invoice.',
    };
  }
}

export async function sendInvoiceAction(
  id: string,
  input: Partial<SendInvoiceInput>,
): Promise<ActionResult<{ invoice: InvoiceWithRelations; demo: boolean }>> {
  const parsed = sendInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? 'Please check recipient details.';
    return { ok: false, error: firstError };
  }

  try {
    const invoice = await getInvoiceById(id);
    if (!invoice) {
      return { ok: false, error: 'Invoice not found.' };
    }
    if (invoice.status === 'void') {
      return { ok: false, error: 'Void invoices cannot be sent.' };
    }

    const emailLimit = await checkRateLimit({
      key: `send-email:${invoice.business_id}`,
      limit: 20,
      windowSeconds: 3600,
    });
    if (!emailLimit.allowed) {
      return {
        ok: false,
        error: 'Email rate limit reached (20/hour). Please try again later.',
      };
    }

    const siteUrl = getSiteUrl();
    const publicUrl = `${siteUrl}/i/${invoice.public_token}`;
    const docLocale: Locale = invoice.locale === 'id' ? 'id' : 'en';
    const emailType = parsed.data.is_reminder
      ? 'invoice_reminder'
      : 'invoice_sent';

    const rendered = renderTagihinEmail(emailType, {
      businessName: invoice.business.name,
      clientName: invoice.client.name,
      invoiceNumber: invoice.number,
      amountDueFormatted: formatMoney(
        invoice.amount_due,
        invoice.currency,
        docLocale,
      ),
      totalFormatted: formatMoney(invoice.total, invoice.currency, docLocale),
      issueDate: formatDateForEmail(invoice.issue_date, docLocale),
      dueDate: formatDateForEmail(invoice.due_date, docLocale),
      publicUrl,
      customMessage: parsed.data.message ?? null,
      locale: docLocale,
    });

    const attachments = [];
    if (parsed.data.attach_pdf) {
      try {
        const pdfBuffer = await renderInvoicePdfBuffer(invoice, { siteUrl });
        attachments.push({
          filename: buildInvoicePdfFilename(invoice),
          content: pdfBuffer,
          contentType: 'application/pdf',
        });
      } catch {
        // Proceed without PDF attachment if rendering fails in an edge environment
      }
    }

    const emailResult = await sendTagihinEmail({
      to: parsed.data.to_email,
      cc: parsed.data.cc_emails,
      replyTo: invoice.business.email,
      fromName: invoice.business.name,
      subject: parsed.data.subject || rendered.subject,
      html: rendered.html,
      text: rendered.text,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    if (emailResult.status === 'failed') {
      return {
        ok: false,
        error: emailResult.error || 'Failed to deliver invoice email.',
      };
    }

    const updated = await markInvoiceSent(id, {
      isReminder: parsed.data.is_reminder,
      emailLog: {
        type: emailType,
        to_email: parsed.data.to_email,
        cc_emails: parsed.data.cc_emails,
        subject: parsed.data.subject || rendered.subject,
        provider_message_id: emailResult.id || null,
        status: 'sent',
      },
    });

    revalidateInvoicePaths(updated.id, updated.public_token);
    return {
      ok: true,
      data: { invoice: updated, demo: emailResult.demo },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to send invoice.',
    };
  }
}

export async function sendReminderAction(
  id: string,
  input: Partial<SendInvoiceInput>,
): Promise<ActionResult<{ invoice: InvoiceWithRelations; demo: boolean }>> {
  return sendInvoiceAction(id, { ...input, is_reminder: true });
}

export async function markInvoiceSentOnlyAction(
  id: string,
): Promise<ActionResult<InvoiceWithRelations>> {
  try {
    const updated = await markInvoiceSent(id);
    revalidateInvoicePaths(updated.id, updated.public_token);
    return { ok: true, data: updated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to mark invoice as sent.',
    };
  }
}

export async function duplicateInvoiceAction(
  id: string,
): Promise<ActionResult<InvoiceWithRelations>> {
  try {
    const cloned = await duplicateInvoice(id);
    revalidateInvoicePaths(cloned.id, cloned.public_token);
    return { ok: true, data: cloned };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to duplicate invoice.',
    };
  }
}

export async function voidInvoiceAction(
  id: string,
  input: VoidInvoiceInput,
): Promise<ActionResult<InvoiceWithRelations>> {
  const parsed = voidInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? 'Please enter a valid reason.';
    return { ok: false, error: firstError };
  }

  try {
    const updated = await voidInvoice(id, parsed.data.reason ?? undefined);
    revalidateInvoicePaths(updated.id, updated.public_token);
    return { ok: true, data: updated };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to void invoice.',
    };
  }
}

export async function regeneratePublicTokenAction(
  id: string,
): Promise<ActionResult<InvoiceWithRelations>> {
  try {
    const updated = await regeneratePublicToken(id);
    revalidateInvoicePaths(updated.id, updated.public_token);
    return { ok: true, data: updated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to regenerate public link.',
    };
  }
}

export async function deleteDraftInvoiceAction(
  id: string,
): Promise<ActionResult<null>> {
  try {
    await deleteDraftInvoice(id);
    revalidateInvoicePaths(id);
    return { ok: true, data: null };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to delete draft invoice.',
    };
  }
}
