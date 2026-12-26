import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { claimGuestInvoiceForCurrentUser } from '@/lib/data/guest-invoices';
import { isDemoMode } from '@/lib/env';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifySameOrigin } from '@/lib/security';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { guestClaimSchema } from '@/lib/validation/guest-invoice';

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

    const rl = await checkRateLimit({
      key: `guest-invoice:claim:${getClientIp(request)}`,
      limit: 20,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    if (!isDemoMode()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return NextResponse.json(
          { ok: false, error: 'Unauthorized' },
          { status: 401 }
        );
      }
    }

    const body = (await request.json().catch(() => null)) as unknown;
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = guestClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Invalid guest invoice token.',
        },
        { status: 400 }
      );
    }

    const result = await claimGuestInvoiceForCurrentUser(
      parsed.data.public_token
    );

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    revalidatePath('/[locale]/app/dashboard', 'page');
    revalidatePath('/[locale]/app/invoices', 'page');
    revalidatePath('/[locale]/app/clients', 'page');

    return NextResponse.json(
      {
        ok: true,
        invoice_id: result.invoice_id,
        already_claimed: result.already_claimed,
      },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to claim guest invoice.';
    const status = message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
