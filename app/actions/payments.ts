'use server';

import { revalidatePath } from 'next/cache';
import {
  deletePayment,
  getInvoiceById,
  recordPayment,
} from '@/lib/data/repository';
import { sendTagihinEmail } from '@/lib/email/send';
import { renderTagihinEmail } from '@/lib/email/templates';
import { getSiteUrl } from '@/lib/env';
import { formatMoney } from '@/lib/money';
import type { PaymentMethod } from '@/lib/types';
import { recordPaymentSchema } from '@/lib/validation/schemas';

export async function recordManualPaymentAction(input: {
  invoice_id: string;
  amount: number; // integer minor units
  method: PaymentMethod;
  paid_at?: string;
  reference?: string;
  notes?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!input.invoice_id?.trim()) {
      return { ok: false, error: 'Invoice ID is required.' };
    }

    const parsed = recordPaymentSchema.safeParse({
      amount: input.amount,
      method: input.method,
      paid_at: input.paid_at,
      reference: input.reference,
      notes: input.notes,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return {
        ok: false,
        error: firstIssue?.message ?? 'Invalid payment details.',
      };
    }

    const existing = await getInvoiceById(input.invoice_id);
    if (!existing) {
      return { ok: false, error: 'Invoice not found.' };
    }

    if (existing.status === 'draft' || existing.status === 'void') {
      return {
        ok: false,
        error: `Cannot record a payment on a ${existing.status} invoice.`,
      };
    }

    if (parsed.data.amount > existing.amount_due) {
      return {
        ok: false,
        error: `Payment amount exceeds amount due (${formatMoney(
          existing.amount_due,
          existing.currency,
          existing.locale
        )}).`,
      };
    }

    let paidAtIso: string | undefined;
    if (parsed.data.paid_at) {
      const candidate =
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.data.paid_at)
          ? new Date(`${parsed.data.paid_at}T12:00:00.000Z`)
          : new Date(parsed.data.paid_at);
      if (Number.isNaN(candidate.getTime())) {
        return { ok: false, error: 'Invalid payment date.' };
      }
      paidAtIso = candidate.toISOString();
    }

    const { invoice: updated } = await recordPayment({
      invoice_id: existing.id,
      amount: parsed.data.amount,
      method: parsed.data.method,
      paid_at: paidAtIso,
      reference: parsed.data.reference ?? null,
      notes: parsed.data.notes ?? null,
      source: 'manual',
    });

    // Notify business owner if this manual payment settled the invoice in full
    if (
      updated.status === 'paid' &&
      existing.status !== 'paid' &&
      updated.business.email
    ) {
      try {
        const siteUrl = getSiteUrl();
        const emailData = {
          businessName: updated.business.name,
          clientName: updated.client.company || updated.client.name,
          invoiceNumber: updated.number,
          amountDueFormatted: formatMoney(
            updated.amount_due,
            updated.currency,
            updated.locale
          ),
          totalFormatted: formatMoney(
            updated.total,
            updated.currency,
            updated.locale
          ),
          amountPaidFormatted: formatMoney(
            parsed.data.amount,
            updated.currency,
            updated.locale
          ),
          issueDate: updated.issue_date,
          dueDate: updated.due_date,
          publicUrl: `${siteUrl}/i/${updated.public_token}`,
          dashboardUrl: `${siteUrl}/app/invoices/${updated.id}`,
          paymentMethod: parsed.data.method.replace('_', ' '),
          paidAt: updated.paid_at,
          locale: updated.locale,
        };
        const rendered = renderTagihinEmail('invoice_paid_owner', emailData);
        await sendTagihinEmail({
          to: updated.business.email,
          fromName: updated.business.name,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
        });
      } catch {
        // Non-blocking notification failure
      }
    }

    revalidatePath('/[locale]/app/dashboard', 'page');
    revalidatePath('/[locale]/app/invoices', 'page');
    revalidatePath(`/[locale]/app/invoices/${existing.id}`, 'page');
    revalidatePath('/[locale]/app/clients', 'page');
    revalidatePath(`/i/${existing.public_token}`, 'page');

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to record manual payment.',
    };
  }
}

export async function deletePaymentAction(input: {
  payment_id: string;
  invoice_id: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!input.payment_id?.trim() || !input.invoice_id?.trim()) {
      return { ok: false, error: 'Payment ID and Invoice ID are required.' };
    }

    const updated = await deletePayment(input.payment_id);

    revalidatePath('/[locale]/app/dashboard', 'page');
    revalidatePath('/[locale]/app/invoices', 'page');
    revalidatePath(`/[locale]/app/invoices/${input.invoice_id}`, 'page');
    revalidatePath('/[locale]/app/clients', 'page');
    revalidatePath(`/i/${updated.public_token}`, 'page');

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete payment.',
    };
  }
}
