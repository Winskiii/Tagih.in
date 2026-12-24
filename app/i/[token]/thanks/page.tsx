import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicThanksClient } from '@/components/public/PublicThanksClient';
import { getPublicInvoiceByToken } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Thank you',
  robots: { index: false, follow: false },
};

export default async function PublicInvoiceThanksPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invoice = await getPublicInvoiceByToken(token, { recordView: false });

  if (!invoice) {
    notFound();
  }

  const businessName =
    invoice.business_snapshot?.name ?? invoice.business.name;

  return (
    <PublicThanksClient
      token={token}
      invoiceNumber={invoice.number}
      businessName={businessName}
      currency={invoice.currency}
      locale={invoice.locale}
      initialStatus={invoice.status}
      initialAmountPaid={invoice.amount_paid}
      initialTotal={invoice.total}
      initialPaidAt={invoice.paid_at}
    />
  );
}
