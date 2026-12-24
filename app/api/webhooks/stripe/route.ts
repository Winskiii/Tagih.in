import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import {
  applyOnlinePayment,
  recordWebhookEvent,
} from '@/lib/data/repository';
import { sendTagihinEmail } from '@/lib/email/send';
import { renderTagihinEmail } from '@/lib/email/templates';
import { getSiteUrl } from '@/lib/env';
import { formatMoney } from '@/lib/money';
import { stripeProvider } from '@/lib/payments/provider';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const event = await stripeProvider.verifyWebhook(request);
  if (!event) {
    return NextResponse.json(
      { error: 'Invalid Stripe webhook signature or payload' },
      { status: 401 }
    );
  }

  try {
    const { inserted } = await recordWebhookEvent({
      provider: 'stripe',
      event_id: event.eventId,
      event_type: event.rawEventType,
      payload: event.payload,
    });

    if (!inserted) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    if (event.eventType === 'paid') {
      const { applied, invoice } = await applyOnlinePayment({
        provider: 'stripe',
        external_id: event.externalId,
        amount: event.amount,
        currency: event.currency,
        method: event.method,
        reference: event.reference,
        paid_at: event.paidAt.toISOString(),
        webhook_event_id: event.eventId,
      });

      if (applied && invoice) {
        const siteUrl = getSiteUrl();
        const businessName =
          invoice.business_snapshot?.name ?? invoice.business.name;
        const businessEmail =
          invoice.business_snapshot?.email ?? invoice.business.email;
        const clientName =
          invoice.client_snapshot?.company ||
          invoice.client_snapshot?.name ||
          invoice.client.company ||
          invoice.client.name;
        const clientEmail =
          invoice.client_snapshot?.email ?? invoice.client.email;

        const emailData = {
          businessName,
          clientName,
          invoiceNumber: invoice.number,
          amountDueFormatted: formatMoney(
            invoice.amount_due,
            invoice.currency,
            invoice.locale
          ),
          totalFormatted: formatMoney(
            invoice.total,
            invoice.currency,
            invoice.locale
          ),
          amountPaidFormatted: formatMoney(
            event.amount,
            invoice.currency,
            invoice.locale
          ),
          issueDate: invoice.issue_date,
          dueDate: invoice.due_date,
          publicUrl: `${siteUrl}/i/${encodeURIComponent(invoice.public_token)}`,
          dashboardUrl: `${siteUrl}/app/invoices/${invoice.id}`,
          paymentMethod: event.method.replace('_', ' '),
          paidAt: event.paidAt.toISOString(),
          locale: invoice.locale,
        };

        try {
          if (businessEmail) {
            const ownerEmail = renderTagihinEmail(
              'invoice_paid_owner',
              emailData
            );
            await sendTagihinEmail({
              to: businessEmail,
              fromName: businessName,
              subject: ownerEmail.subject,
              html: ownerEmail.html,
              text: ownerEmail.text,
            });
          }

          if (clientEmail) {
            const receiptEmail = renderTagihinEmail(
              'payment_receipt',
              emailData
            );
            await sendTagihinEmail({
              to: clientEmail,
              replyTo: businessEmail,
              fromName: businessName,
              subject: receiptEmail.subject,
              html: receiptEmail.html,
              text: receiptEmail.text,
            });
          }
        } catch (emailErr) {
          console.error('[webhook/stripe] email notification failed:', emailErr);
        }

        revalidatePath('/[locale]/app/dashboard', 'page');
        revalidatePath('/[locale]/app/invoices', 'page');
        revalidatePath(`/[locale]/app/invoices/${invoice.id}`, 'page');
        revalidatePath(`/i/${invoice.public_token}`, 'page');
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[webhook/stripe] processing error:', err);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
