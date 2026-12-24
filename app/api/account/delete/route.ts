import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isDemoMode } from '@/lib/env';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifySameOrigin } from '@/lib/security';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEMO_STORE_FILE = path.join(process.cwd(), '.tagihin-demo-data.json');

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit({
    key: `acct-delete:${getClientIp(request)}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many deletion attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
    );
  }

  let body: { confirmation?: unknown } | null = null;
  try {
    body = (await request.json()) as { confirmation?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  if (!body || body.confirmation !== 'DELETE') {
    return NextResponse.json(
      { error: 'Confirmation must be exactly "DELETE".' },
      { status: 400 }
    );
  }

  if (isDemoMode()) {
    try {
      await fs.unlink(DEMO_STORE_FILE);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code !== 'ENOENT') {
        return NextResponse.json(
          { error: 'Failed to reset local demo store.' },
          { status: 500 }
        );
      }
    }

    // Clear in-memory singleton cache so the demo workspace resets cleanly
    const globalForDemo = globalThis as typeof globalThis & {
      __tagihinDemoDb?: unknown;
    };
    delete globalForDemo.__tagihinDemoDb;

    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);

    if (deleteError) {
      return NextResponse.json(
        { error: deleteError.message || 'Failed to delete user account.' },
        { status: 500 }
      );
    }

    try {
      await supabase.auth.signOut();
    } catch {
      // User is already deleted; ignore signOut cookie cleanup errors
    }

    return NextResponse.json({ ok: true, mode: 'live' });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to delete account.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
