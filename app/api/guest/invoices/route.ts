import { NextResponse } from 'next/server';
import { createGuestInvoice } from '@/lib/data/guest-invoices';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifySameOrigin } from '@/lib/security';
import { guestInvoiceSchema } from '@/lib/validation/guest-invoice';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const ip = getClientIp(request);
    const rl = await checkRateLimit({
      key: `guest-invoice:create:${ip}`,
      limit: 20,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Too many invoices created. Please try again in a few minutes.',
        },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as unknown;
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = guestInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Invalid invoice details.',
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const created = await createGuestInvoice(parsed.data, { creatorIp: ip });

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        public_token: created.public_token,
        public_url: `/i/${created.public_token}`,
        pdf_url: `/api/guest/invoices/${created.public_token}/pdf`,
        persisted: created.persisted,
        invoice: created.invoice,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create guest invoice.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
