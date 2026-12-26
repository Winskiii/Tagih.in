import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicInvoiceClient } from '@/components/public/PublicInvoiceClient';
import { getGuestInvoiceByToken } from '@/lib/data/guest-invoices';
import { getPublicInvoiceByToken } from '@/lib/data/repository';
import type { InvoiceWithRelations } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function resolvePublicOrGuestInvoice(
  token: string,
  options: { recordView: boolean }
): Promise<{ invoice: InvoiceWithRelations; isGuest: boolean } | null> {
  const workspaceInvoice = await getPublicInvoiceByToken(token, options);
  if (workspaceInvoice) {
    return { invoice: workspaceInvoice, isGuest: false };
  }

  const guestResult = await getGuestInvoiceByToken(token);
  if (!guestResult) {
    return null;
  }

  // Ensure guest invoices never render broken online checkout buttons.
  return {
    invoice: {
      ...guestResult.invoice,
      business: {
        ...guestResult.invoice.business,
        online_payments_enabled: false,
      },
    },
    isGuest: true,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const resolved = await resolvePublicOrGuestInvoice(token, {
    recordView: false,
  });

  if (!resolved) {
    return {
      title: 'Invoice not found',
      robots: { index: false, follow: false },
    };
  }

  const { invoice } = resolved;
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
  const resolved = await resolvePublicOrGuestInvoice(token, {
    recordView: true,
  });

  if (!resolved) {
    notFound();
  }

  return <PublicInvoiceClient invoice={resolved.invoice} />;
}
