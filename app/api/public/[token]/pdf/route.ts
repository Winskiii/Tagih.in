import { NextResponse } from 'next/server';
import { DEMO_SAMPLE_PUBLIC_TOKEN } from '@/lib/demo-store';
import { getGuestInvoiceByToken } from '@/lib/data/guest-invoices';
import {
  getPublicInvoiceByToken,
  getSampleDemoInvoice,
} from '@/lib/data/repository';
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
      key: `pub-pdf:${getClientIp(request)}`,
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
      return NextResponse.json({ error: 'Invalid invoice link' }, { status: 400 });
    }
    const workspaceInvoice = await getPublicInvoiceByToken(token, {
      recordView: false,
    });
    const invoice =
      workspaceInvoice ??
      (await getGuestInvoiceByToken(token))?.invoice ??
      (token === DEMO_SAMPLE_PUBLIC_TOKEN ? getSampleDemoInvoice() : null);

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const url = new URL(request.url);
    const disposition =
      url.searchParams.get('disposition') === 'inline'
        ? 'inline'
        : 'attachment';

    const buf = await renderInvoicePdfBuffer(invoice, {
      siteUrl: getSiteUrl(),
    });
    const rawFilename = buildInvoicePdfFilename(invoice);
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
