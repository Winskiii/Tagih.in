import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ locale: string }> }
) {
  const { locale } = await context.params;
  const localePrefix = locale === 'id' ? '/id' : '';
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Automatic Demo Mode fallback when Supabase is not configured
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(
      new URL(`${localePrefix}/app/dashboard`, url.origin)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL(`${localePrefix}/login?error=expired`, url.origin)
    );
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options?: Parameters<typeof cookieStore.set>[2];
        }>
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Ignore cookie writes when headers are immutable
        }
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(
      new URL(`${localePrefix}/login?error=expired`, url.origin)
    );
  }

  if (next && next.startsWith('/')) {
    return NextResponse.redirect(new URL(next, url.origin));
  }

  const { data: business } = await supabase
    .from('businesses')
    .select('id, onboarding_completed_at')
    .eq('owner_id', data.user.id)
    .maybeSingle();

  const destination = business?.onboarding_completed_at
    ? `${localePrefix}/app/dashboard`
    : `${localePrefix}/onboarding`;

  return NextResponse.redirect(new URL(destination, url.origin));
}
