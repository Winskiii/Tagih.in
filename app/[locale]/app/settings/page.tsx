import * as React from 'react';
import { SettingsClient } from '@/components/settings/SettingsClient';
import { getActiveContext } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const ctx = await getActiveContext();

  return (
    <SettingsClient
      profile={ctx.profile}
      business={ctx.business}
      bankAccounts={ctx.bankAccounts}
      taxRates={ctx.taxRates}
      isDemo={ctx.isDemo}
    />
  );
}
