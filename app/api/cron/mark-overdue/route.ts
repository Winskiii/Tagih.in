import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { markOverdueInvoices } from '@/lib/data/repository';
import { env } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorizedCronRequest(request: Request): {
  authorized: boolean;
  status: number;
  error?: string;
} {
  const secret = env.CRON_SECRET;
  const authHeader = request.headers.get('authorization') ?? '';

  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return {
        authorized: false,
        status: 500,
        error: 'CRON_SECRET is not configured.',
      };
    }
    return { authorized: true, status: 200 };
  }

  const expected = `Bearer ${secret}`;
  const actualDigest = crypto.createHash('sha256').update(authHeader, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();

  if (!crypto.timingSafeEqual(actualDigest, expectedDigest)) {
    return { authorized: false, status: 401, error: 'Unauthorized' };
  }

  return { authorized: true, status: 200 };
}

async function handleMarkOverdue(request: Request) {
  const auth = isAuthorizedCronRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const { count } = await markOverdueInvoices();
    return NextResponse.json({ ok: true, updated: count });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to mark overdue invoices.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return handleMarkOverdue(request);
}

export async function GET(request: Request) {
  return handleMarkOverdue(request);
}
