import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ locale: string }> }
) {
  const { locale } = await context.params;
  const localePrefix = locale === 'id' ? '/id' : '';
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const next = url.searchParams.get('next');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  // Automatic Demo Mode fallback when Supabase is not configured
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(
      new URL(`${localePrefix}/app/dashboard`, url.origin)
    );
  }

  if (!code && !(tokenHash && type)) {
    return NextResponse.redirect(
      new URL(`${localePrefix}/login?error=expired`, url.origin)
    );
  }

  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: CookieOptions;
  }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options?: CookieOptions;
        }>
      ) {
        cookiesToSet.forEach((c) => pendingCookies.push(c));
      },
    },
  });

  let userId: string | null = null;

  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error && data.user) {
      userId = data.user.id;
    }
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      userId = data.user.id;
    }
  }

  if (!userId) {
    return NextResponse.redirect(
      new URL(`${localePrefix}/login?error=expired`, url.origin)
    );
  }

  let destination = `${localePrefix}/onboarding`;
  if (next && next.startsWith('/')) {
    destination = next;
  } else {
    const { data: business } = await supabase
      .from('businesses')
      .select('id, onboarding_completed_at')
      .eq('owner_id', userId)
      .maybeSingle();

    destination = business?.onboarding_completed_at
      ? `${localePrefix}/app/dashboard`
      : `${localePrefix}/onboarding`;
  }

  const response = NextResponse.redirect(new URL(destination, url.origin));
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}
