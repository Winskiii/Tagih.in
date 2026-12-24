import createMiddleware from 'next-intl/middleware';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

function stripLocalePrefix(pathname: string): {
  localePrefix: string;
  stripped: string;
} {
  if (pathname === '/id' || pathname.startsWith('/id/')) {
    return { localePrefix: '/id', stripped: pathname.slice(3) || '/' };
  }
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    return { localePrefix: '', stripped: pathname.slice(3) || '/' };
  }
  return { localePrefix: '', stripped: pathname };
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public invoice links and API routes bypass next-intl locale routing
  if (
    pathname.startsWith('/i/') ||
    pathname === '/i' ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/')
  ) {
    return NextResponse.next();
  }

  // Run next-intl routing first (also handles /auth/callback -> /[locale]/auth/callback)
  const response = intlMiddleware(request);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  // In Demo Mode (no Supabase keys), allow full workspace preview without login gate
  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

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
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { localePrefix, stripped } = stripLocalePrefix(pathname);
  const isProtectedRoute =
    stripped === '/app' ||
    stripped.startsWith('/app/') ||
    stripped === '/onboarding';

  if (isProtectedRoute && !user) {
    const loginUrl = new URL(`${localePrefix}/login`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next|.*\\..*).*)'],
};
