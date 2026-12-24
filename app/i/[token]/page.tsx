import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicInvoiceClient } from '@/components/public/PublicInvoiceClient';
import { getPublicInvoiceByToken } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const invoice = await getPublicInvoiceByToken(token, { recordView: false });

  if (!invoice) {
    return {
      title: 'Invoice not found',
      robots: { index: false, follow: false },
    };
  }

  const businessName =
    invoice.business_snapshot?.name ?? invoice.business.name;

  return {
    title: `Invoice ${invoice.number} — ${businessName}`,
    robots: { index: false, follow: false },
  };
}

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invoice = await getPublicInvoiceByToken(token, { recordView: true });

  if (!invoice) {
    notFound();
  }

  return <PublicInvoiceClient invoice={invoice} />;
}
