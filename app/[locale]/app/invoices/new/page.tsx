import * as React from 'react';
import { getActiveContext, listClients } from '@/lib/data/repository';
import { InvoiceEditor } from '@/components/invoice/InvoiceEditor';

export const dynamic = 'force-dynamic';

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const [{ clientId }, ctx, clients] = await Promise.all([
    searchParams,
    getActiveContext(),
    listClients(),
  ]);

  return (
    <InvoiceEditor
      mode="create"
      business={ctx.business}
      clients={clients}
      bankAccounts={ctx.bankAccounts}
      taxRates={ctx.taxRates}
      initialClientId={clientId}
    />
  );
}
