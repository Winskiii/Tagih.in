import * as React from 'react';
import { notFound } from 'next/navigation';
import { getActiveContext, getClientById } from '@/lib/data/repository';
import { ClientDetailClient } from '@/components/clients/ClientDetailClient';

export const dynamic = 'force-dynamic';

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [client, ctx] = await Promise.all([
    getClientById(id),
    getActiveContext(),
  ]);

  if (!client) {
    notFound();
  }

  return (
    <ClientDetailClient
      client={client}
      defaultCurrency={ctx.business.default_currency}
    />
  );
}
