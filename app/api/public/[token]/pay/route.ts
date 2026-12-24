import { NextResponse } from 'next/server';
import {
  getOrCreatePaymentLink,
  getPublicInvoiceByToken,
} from '@/lib/data/repository';
import { getSiteUrl } from '@/lib/env';
import { getPaymentProvider } from '@/lib/payments/provider';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSafePublicToken, verifySameOrigin } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit({
      key: `pub-pay:${getClientIp(request)}`,
      limit: 60,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const { token } = await context.params;
    if (!isSafePublicToken(token)) {
      return NextResponse.json(
        { error: 'Invalid invoice link.' },
        { status: 400 }
      );
    }
    const invoice = await getPublicInvoiceByToken(token, {
      recordView: false,
    });

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    if (!invoice.business.online_payments_enabled) {
      return NextResponse.json(
        { error: 'Online payments are disabled for this business.' },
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
        { error: 'This invoice is not payable.' },
        { status: 400 }
      );
    }

    const provider = getPaymentProvider(invoice.currency);

    if (!provider.isLive) {
      return NextResponse.json({
        mode: 'demo' as const,
        provider: provider.name,
        amount: invoice.amount_due,
        currency: invoice.currency,
      });
    }

    const siteUrl = getSiteUrl();
    const successUrl = `${siteUrl}/i/${encodeURIComponent(token)}/thanks`;
    const failureUrl = `${siteUrl}/i/${encodeURIComponent(token)}`;

    const link = await getOrCreatePaymentLink({
      invoice_id: invoice.id,
      provider: provider.name,
      createRemoteLink: async ({ invoice: inv, externalId, amount, currency }) => {
        const result = await provider.createPaymentLink({
          invoiceId: inv.id,
          invoiceNumber: inv.number,
          externalId,
          amount,
          currency,
          payerEmail: inv.client_snapshot?.email ?? inv.client.email,
          payerName: inv.client_snapshot?.name ?? inv.client.name,
          description: `Invoice ${inv.number} — ${inv.business_snapshot?.name ?? inv.business.name}`,
          successUrl,
          failureUrl,
          durationSeconds: 86400,
        });

        return {
          externalId: result.externalId,
          providerRef: result.providerRef,
          url: result.url,
          expiresAt: result.expiresAt,
        };
      },
    });

    return NextResponse.json({
      mode: 'live' as const,
      provider: provider.name,
      url: link.url,
      expiresAt: link.expires_at,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to initialize online payment.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
