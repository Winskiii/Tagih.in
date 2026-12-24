import { NextResponse } from 'next/server';
import { getInvoiceById } from '@/lib/data/repository';
import { getSiteUrl } from '@/lib/env';
import {
  buildInvoicePdfFilename,
  renderInvoicePdfBuffer,
} from '@/lib/pdf/InvoicePdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
