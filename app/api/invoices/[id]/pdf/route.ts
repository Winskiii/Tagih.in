import { NextResponse } from 'next/server';
import { getInvoiceById } from '@/lib/data/repository';
import { getSiteUrl, isDemoMode } from '@/lib/env';
import {
  buildInvoicePdfFilename,
  renderInvoicePdfBuffer,
} from '@/lib/pdf/InvoicePdf';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isValidUuid } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const rl = await checkRateLimit({
      key: `inv-pdf:${getClientIp(request)}`,
      limit: 60,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const { id } = await context.params;
    if (!isDemoMode() && !isValidUuid(id)) {
      return NextResponse.json({ error: 'Invalid invoice ID' }, { status: 400 });
    }
    const invoice = await getInvoiceById(id);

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
    const filename = buildInvoicePdfFilename(invoice);

    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate invoice PDF';
    const status = message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
