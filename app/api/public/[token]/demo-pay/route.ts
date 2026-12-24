import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import {
  applyOnlinePayment,
  getOrCreatePaymentLink,
  getPublicInvoiceByToken,
  recordPayment,
} from '@/lib/data/repository';
import { sendTagihinEmail } from '@/lib/email/send';
import { renderTagihinEmail } from '@/lib/email/templates';
import { getSiteUrl, isDemoMode } from '@/lib/env';
import { formatMoney } from '@/lib/money';
import { getPaymentProvider } from '@/lib/payments/provider';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSafePublicToken, verifySameOrigin } from '@/lib/security';
import type { InvoiceWithRelations, PaymentMethod } from '@/lib/types';
import { paymentMethodSchema } from '@/lib/validation/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit({
      key: `pub-demo-pay:${getClientIp(request)}`,
      limit: 15,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const { token } = await context.params;
    if (!isSafePublicToken(token)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid invoice link.' },
        { status: 400 }
      );
    }

    const invoice = await getPublicInvoiceByToken(token, {
      recordView: false,
    });

    if (!invoice) {
      return NextResponse.json(
        { ok: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    if (!invoice.business.online_payments_enabled) {
      return NextResponse.json(
        { ok: false, error: 'Online payments are disabled for this business.' },
        { status: 400 }
      );
    }

    if (
      invoice.status === 'paid' ||
      invoice.status === 'void' ||
      invoice.status === 'draft' ||
      invoice.amount_due <= 0
    ) {
      return NextResponse.json(
        { ok: false, error: 'This invoice is already paid or cannot be paid.' },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      method?: unknown;
    };

    const provider = getPaymentProvider(invoice.currency);

    // CRITICAL SECURITY GUARD: never allow simulated/free settlement when a live
    // payment provider (Xendit / Stripe) is configured for this invoice's currency!
    if (provider.isLive) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Simulated payment is disabled when live payment checkout is active.',
        },
        { status: 403 }
      );
    }
    const defaultMethod: PaymentMethod =
      invoice.currency === 'IDR' ? 'qris' : 'card';
    const parsedMethod = paymentMethodSchema.safeParse(body?.method);
    const method: PaymentMethod = parsedMethod.success
      ? parsedMethod.data
      : defaultMethod;

    const paidAmount = invoice.amount_due;
    const reference = `DEMO-${provider.name.toUpperCase()}-${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;

    let settledInvoice: InvoiceWithRelations | null = null;

    if (isDemoMode()) {
      const result = await recordPayment({
        invoice_id: invoice.id,
        amount: paidAmount,
        method,
        source: provider.name,
        reference,
        notes: `Demo checkout via ${method.replace('_', ' ')}`,
      });
      settledInvoice = result.invoice;
    } else {
      // When Supabase is configured without live payment keys, settle via admin-backed payment link
      const siteUrl = getSiteUrl();
      const link = await getOrCreatePaymentLink({
        invoice_id: invoice.id,
        provider: provider.name,
        createRemoteLink: async ({ externalId }) => ({
          externalId,
          providerRef: reference,
          url: `${siteUrl}/i/${encodeURIComponent(token)}/thanks`,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        }),
      });
      const result = await applyOnlinePayment({
        provider: provider.name,
        external_id: link.external_id,
        amount: paidAmount,
        currency: invoice.currency,
        method,
        reference,
        paid_at: new Date().toISOString(),
      });
      settledInvoice = result.invoice ?? invoice;
    }

    // Send receipt and owner notification emails (non-blocking)
    try {
      const target = settledInvoice ?? invoice;
      const siteUrl = getSiteUrl();
      const clientEmail = target.client_snapshot?.email ?? target.client.email;
      const businessEmail = target.business_snapshot?.email ?? target.business.email;
      const businessName = target.business_snapshot?.name ?? target.business.name;
      const clientName =
        target.client_snapshot?.company ||
        target.client_snapshot?.name ||
        target.client.company ||
        target.client.name;

      const emailData = {
        businessName,
        clientName,
        invoiceNumber: target.number,
        amountDueFormatted: formatMoney(
          target.amount_due,
          target.currency,
          target.locale
        ),
        totalFormatted: formatMoney(target.total, target.currency, target.locale),
        amountPaidFormatted: formatMoney(
          paidAmount,
          target.currency,
          target.locale
        ),
        issueDate: target.issue_date,
        dueDate: target.due_date,
        publicUrl: `${siteUrl}/i/${encodeURIComponent(token)}`,
        dashboardUrl: `${siteUrl}/app/invoices/${target.id}`,
        paymentMethod: method.replace('_', ' '),
        paidAt: target.paid_at ?? new Date().toISOString(),
        locale: target.locale,
      };

      if (clientEmail) {
        const receipt = renderTagihinEmail('payment_receipt', emailData);
        await sendTagihinEmail({
          to: clientEmail,
          replyTo: businessEmail,
          fromName: businessName,
          subject: receipt.subject,
          html: receipt.html,
          text: receipt.text,
        });
      }

      if (businessEmail) {
        const ownerNotice = renderTagihinEmail('invoice_paid_owner', emailData);
        await sendTagihinEmail({
          to: businessEmail,
          fromName: businessName,
          subject: ownerNotice.subject,
          html: ownerNotice.html,
          text: ownerNotice.text,
        });
      }
    } catch {
      // Non-blocking email error
    }

    revalidatePath('/[locale]/app/dashboard', 'page');
    revalidatePath('/[locale]/app/invoices', 'page');
    revalidatePath(`/[locale]/app/invoices/${invoice.id}`, 'page');
    revalidatePath(`/i/${token}`, 'page');
    revalidatePath(`/i/${token}/thanks`, 'page');

    return NextResponse.json({
      ok: true,
      redirectUrl: `/i/${encodeURIComponent(token)}/thanks`,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Demo payment failed.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
