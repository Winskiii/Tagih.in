import * as React from 'react';
import { getActiveContext, listClients } from '@/lib/data/repository';
import { ClientsListClient } from '@/components/clients/ClientsListClient';

export const dynamic = 'force-dynamic';

export default async function ClientsPage() {
  const [clients, ctx] = await Promise.all([
    listClients(),
    getActiveContext(),
  ]);

  return (
    <ClientsListClient
      clients={clients}
      defaultCurrency={ctx.business.default_currency}
    />
  );
}
