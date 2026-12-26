import * as React from 'react';
import { getLocale } from 'next-intl/server';
import { redirect } from '@/i18n/routing';
import { getActiveContext } from '@/lib/data/repository';
import { AppShell } from '@/components/layout/AppShell';

export const dynamic = 'force-dynamic';

export default async function AppAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let ctx: Awaited<ReturnType<typeof getActiveContext>>;
  try {
    ctx = await getActiveContext();
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'Unauthorized') {
      const locale = await getLocale();
      redirect({ href: '/login', locale });
    }
    throw err;
  }

  const { business, profile, isDemo } = ctx;
  const resolvedUserName =
    profile.full_name?.trim() ||
    profile.email?.split('@')[0]?.trim() ||
    business.name ||
    'User';

  return (
    <AppShell
      businessName={business.name}
      userName={resolvedUserName}
      userEmail={profile.email}
      isDemoMode={isDemo}
    >
      {children}
    </AppShell>
  );
}
