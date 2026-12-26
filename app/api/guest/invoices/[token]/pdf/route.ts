import { NextResponse } from 'next/server';
import { getGuestInvoiceByToken } from '@/lib/data/guest-invoices';
import { getSiteUrl } from '@/lib/env';
import {
  buildInvoicePdfFilename,
  renderInvoicePdfBuffer,
} from '@/lib/pdf/InvoicePdf';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSafePublicToken, sanitizeSingleLine } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const rl = await checkRateLimit({
      key: `guest-invoice:pdf:${getClientIp(request)}`,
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
        { error: 'Invalid invoice link' },
        { status: 400 }
      );
    }

    const guestResult = await getGuestInvoiceByToken(token);
    if (!guestResult) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    const url = new URL(request.url);
    const disposition =
      url.searchParams.get('disposition') === 'inline'
        ? 'inline'
        : 'attachment';

    const buf = await renderInvoicePdfBuffer(guestResult.invoice, {
      siteUrl: getSiteUrl(),
    });
    const rawFilename = buildInvoicePdfFilename(guestResult.invoice);
    const safeFilename =
      sanitizeSingleLine(rawFilename, 120).replace(/["\\]/g, '') ||
      'invoice.pdf';

    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate invoice PDF';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
