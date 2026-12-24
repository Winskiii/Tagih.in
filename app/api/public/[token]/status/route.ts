import { NextResponse } from 'next/server';
import { getPublicInvoiceByToken } from '@/lib/data/repository';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSafePublicToken } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const rl = await checkRateLimit({
      key: `pub-status:${getClientIp(request)}`,
      limit: 120,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const { token } = await context.params;
    if (!isSafePublicToken(token)) {
      return NextResponse.json({ error: 'Invalid invoice link' }, { status: 400 });
    }

    const invoice = await getPublicInvoiceByToken(token, {
      recordView: false,
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        status: invoice.status,
        is_overdue: invoice.is_overdue,
        amount_paid: invoice.amount_paid,
        amount_due: invoice.amount_due,
        paid_at: invoice.paid_at,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to fetch invoice status';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
