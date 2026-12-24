import * as React from 'react';
import { notFound } from 'next/navigation';
import { redirect } from '@/i18n/routing';
import {
  getActiveContext,
  getInvoiceById,
  listClients,
} from '@/lib/data/repository';
import { InvoiceEditor } from '@/components/invoice/InvoiceEditor';

export const dynamic = 'force-dynamic';

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const [invoice, ctx, clients] = await Promise.all([
    getInvoiceById(id),
    getActiveContext(),
    listClients({ includeArchived: true }),
  ]);

  if (!invoice) {
    notFound();
  }

  if (invoice.status === 'paid' || invoice.status === 'void') {
    redirect({
      href: `/app/invoices/${invoice.id}`,
      locale: locale as 'en' | 'id',
    });
  }

  // Keep active clients plus the currently attached client even if archived
  const visibleClients = clients.filter(
    (c) => !c.archived_at || c.id === invoice.client_id,
  );

  return (
    <InvoiceEditor
      mode="edit"
      business={ctx.business}
      clients={visibleClients}
      bankAccounts={ctx.bankAccounts}
      taxRates={ctx.taxRates}
      initialInvoice={invoice}
    />
  );
}
