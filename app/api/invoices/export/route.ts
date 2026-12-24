import { NextResponse } from 'next/server';
import { buildInvoicesCsv } from '@/lib/csv';
import { getActiveContext, listInvoices } from '@/lib/data/repository';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { DisplayInvoiceStatus } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_STATUSES: ReadonlySet<DisplayInvoiceStatus | 'all'> = new Set([
  'all',
  'draft',
  'sent',
  'viewed',
  'partially_paid',
  'paid',
  'overdue',
  'void',
]);

const YEAR_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function GET(request: Request) {
  try {
    const rl = await checkRateLimit({
      key: `inv-export:${getClientIp(request)}`,
      limit: 20,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many export requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    await getActiveContext();

    const url = new URL(request.url);
    const rawMonth = (url.searchParams.get('month') ?? '').trim();
    const rawStatus = (url.searchParams.get('status') ?? 'all').trim();
    const search = (url.searchParams.get('search') ?? '').trim();

    const validMonth = YEAR_MONTH_PATTERN.test(rawMonth) ? rawMonth : '';
    const status: DisplayInvoiceStatus | 'all' = ALLOWED_STATUSES.has(
      rawStatus as DisplayInvoiceStatus | 'all',
    )
      ? (rawStatus as DisplayInvoiceStatus | 'all')
      : 'all';

    const invoices = await listInvoices({
      status,
      search: search || undefined,
    });

    const filtered = validMonth
      ? invoices.filter((inv) => inv.issue_date.startsWith(validMonth))
      : invoices;

    const csv = buildInvoicesCsv(filtered);
    const filename = `tagihin-invoices-${validMonth || 'all'}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to export invoices CSV';
    const statusCode = message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
