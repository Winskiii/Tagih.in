import * as React from 'react';
import { listInvoices } from '@/lib/data/repository';
import { InvoicesListClient } from '@/components/invoice/InvoicesListClient';

export const dynamic = 'force-dynamic';

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string }>;
}) {
  const [{ status, search }, invoices] = await Promise.all([
    searchParams,
    listInvoices(),
  ]);

  return (
    <InvoicesListClient
      invoices={invoices}
      initialStatus={status}
      initialSearch={search ?? ''}
    />
  );
}
