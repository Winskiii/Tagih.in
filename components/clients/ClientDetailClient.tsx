'use client';

import * as React from 'react';
import {
  Archive,
  ArrowLeft,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  Badge,
  Button,
  Card,
  Modal,
  StatusBadge,
  buttonStyles,
  useToast,
} from '@/components/ui';
import { ClientDialog } from '@/components/clients/ClientDialog';
import { archiveClientAction } from '@/app/actions/clients';
import { formatMoney } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import type {
  ClientWithTotals,
  CurrencyCode,
  Invoice,
  Locale,
} from '@/lib/types';

export interface ClientDetailClientProps {
  client: ClientWithTotals & { invoices: Invoice[] };
  defaultCurrency: CurrencyCode;
}

function formatDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function ClientDetailClient({
  client,
  defaultCurrency,
}: ClientDetailClientProps) {
  const t = useTranslations('clients');
  const ti = useTranslations('invoices');
  const tc = useTranslations('common');
  const locale = (useLocale() === 'id' ? 'id' : 'en') as Locale;
  const router = useRouter();
  const { toast } = useToast();

  const [editOpen, setEditOpen] = React.useState(false);
  const [archiveOpen, setArchiveOpen] = React.useState(false);
  const [archiving, setArchiving] = React.useState(false);

  const displayName = client.company || client.name;

  async function handleArchive() {
    setArchiving(true);
    try {
      const res = await archiveClientAction(client.id);
      if (!res.ok) {
        toast({ variant: 'error', title: res.error });
        return;
      }
      toast({
        variant: 'success',
        title: `${displayName} archived`,
      });
      setArchiveOpen(false);
      router.push('/app/clients');
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div>
      {/* Back link */}
      <Link
        href="/app/clients"
        className="inline-flex items-center gap-1.5 text-[14px] text-[#777b86] transition-colors hover:text-[#17191c]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        <span>{t('title')}</span>
      </Link>

      {/* Header */}
      <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif-display text-[32px] md:text-[44px] leading-[1.2] tracking-[-0.66px] text-[#17191c]">
              {displayName}
            </h1>
            {client.archived_at && <Badge variant="dashed">Archived</Badge>}
          </div>
          {client.company && client.name !== client.company && (
            <p className="mt-1 text-[16px] text-[#777b86]">{client.name}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Pencil className="h-4 w-4" strokeWidth={1.5} />}
            onClick={() => setEditOpen(true)}
          >
            {tc('edit')}
          </Button>
          {!client.archived_at && (
            <Button
              variant="subtle"
              size="sm"
              leftIcon={<Archive className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => setArchiveOpen(true)}
            >
              {t('archive')}
            </Button>
          )}
          <Link
            href={`/app/invoices/new?clientId=${client.id}`}
            className={buttonStyles({ variant: 'primary', size: 'sm' })}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            {t('createInvoiceFor', { name: client.name })}
          </Link>
        </div>
      </div>

      {/* 3 Floating Artifact Total Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card variant="artifact" padding="md">
          <p className="text-[14px] text-[#979799]">{t('billed')}</p>
          <p className="mt-2 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c] tabular-nums">
            {formatMoney(client.total_billed, client.display_currency, locale)}
          </p>
          <p className="mt-1.5 text-[13px] text-[#777b86] tabular-nums">
            {client.invoice_count}{' '}
            {client.invoice_count === 1 ? 'invoice' : 'invoices'}
          </p>
        </Card>

        <Card variant="artifact" padding="md">
          <p className="text-[14px] text-[#979799]">{t('paid')}</p>
          <p className="mt-2 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c] tabular-nums">
            {formatMoney(client.total_paid, client.display_currency, locale)}
          </p>
          <p className="mt-1.5 text-[13px] text-[#777b86]">
            {client.display_currency}
          </p>
        </Card>

        <Card variant="artifact" padding="md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] text-[#979799]">{t('outstanding')}</p>
            {client.total_outstanding > 0 && (
              <Badge variant="peach" className="h-6 text-[12px]">
                Open
              </Badge>
            )}
          </div>
          <p className="mt-2 text-[26px] font-[480] leading-[1.18] tracking-[-0.23px] text-[#17191c] tabular-nums">
            {formatMoney(
              client.total_outstanding,
              client.display_currency,
              locale,
            )}
          </p>
          <p className="mt-1.5 text-[13px] text-[#777b86]">
            {client.display_currency}
          </p>
        </Card>
      </div>

      {/* Contact Neutral Card + Invoices Table */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Contact Neutral Card */}
        <Card variant="neutral" padding="md" className="lg:col-span-4">
          <h2 className="text-[16px] font-[480] text-[#17191c]">
            Contact details
          </h2>

          <dl className="mt-4 space-y-3.5 text-[14px]">
            <div>
              <dt className="text-[12px] text-[#979799]">{t('name')}</dt>
              <dd className="mt-0.5 text-[#17191c]">{client.name}</dd>
            </div>

            {client.email && (
              <div>
                <dt className="text-[12px] text-[#979799]">{t('email')}</dt>
                <dd className="mt-0.5 flex items-center gap-2 text-[#17191c]">
                  <Mail className="h-3.5 w-3.5 text-[#777b86]" strokeWidth={1.5} />
                  <a
                    href={`mailto:${client.email}`}
                    className="truncate hover:underline underline-offset-4"
                  >
                    {client.email}
                  </a>
                </dd>
              </div>
            )}

            {client.cc_emails && client.cc_emails.length > 0 && (
              <div>
                <dt className="text-[12px] text-[#979799]">CC</dt>
                <dd className="mt-0.5 break-all text-[#777b86]">
                  {client.cc_emails.join(', ')}
                </dd>
              </div>
            )}

            {client.phone && (
              <div>
                <dt className="text-[12px] text-[#979799]">{t('phone')}</dt>
                <dd className="mt-0.5 flex items-center gap-2 text-[#17191c] tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#777b86]" strokeWidth={1.5} />
                  <span>{client.phone}</span>
                </dd>
              </div>
            )}

            {client.address && (
              <div>
                <dt className="text-[12px] text-[#979799]">{t('address')}</dt>
                <dd className="mt-0.5 flex items-start gap-2 text-[#777b86]">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#777b86]"
                    strokeWidth={1.5}
                  />
                  <span className="whitespace-pre-line">{client.address}</span>
                </dd>
              </div>
            )}

            {client.npwp && (
              <div>
                <dt className="text-[12px] text-[#979799]">{t('npwp')}</dt>
                <dd className="mt-0.5 text-[#17191c] tabular-nums">
                  {client.npwp}
                </dd>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-[#ececec] pt-3">
              <div>
                <dt className="text-[12px] text-[#979799]">{t('currency')}</dt>
                <dd className="mt-0.5 text-[#17191c]">
                  {client.currency ?? `Default (${defaultCurrency})`}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#979799]">{t('locale')}</dt>
                <dd className="mt-0.5 text-[#17191c]">
                  {client.locale === 'id' ? 'Bahasa Indonesia' : 'English'}
                </dd>
              </div>
            </div>

            {client.notes && (
              <div className="border-t border-[#ececec] pt-3">
                <dt className="text-[12px] text-[#979799]">{t('notes')}</dt>
                <dd className="mt-1 whitespace-pre-line text-[#777b86]">
                  {client.notes}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        {/* Client's Invoices */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-[480] text-[#17191c]">
              {ti('title')}
            </h2>
            <span className="text-[13px] text-[#777b86] tabular-nums">
              {client.invoices.length}
            </span>
          </div>

          {client.invoices.length === 0 ? (
            <Card variant="neutral" padding="lg" className="mt-4 text-center">
              <p className="font-serif-display text-[22px] text-[#17191c]">
                No invoices yet for {displayName}.
              </p>
              <div className="mt-5">
                <Link
                  href={`/app/invoices/new?clientId=${client.id}`}
                  className={buttonStyles({ variant: 'primary', size: 'sm' })}
                >
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                  {t('createInvoiceFor', { name: client.name })}
                </Link>
              </div>
            </Card>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ececec]">
                    <th className="pb-3 pr-4 text-[14px] font-normal text-[#979799]">
                      {ti('columns.number')}
                    </th>
                    <th className="pb-3 px-3 text-[14px] font-normal text-[#979799]">
                      {ti('columns.issueDate')}
                    </th>
                    <th className="pb-3 px-3 text-[14px] font-normal text-[#979799]">
                      {ti('columns.dueDate')}
                    </th>
                    <th className="pb-3 px-3 text-[14px] font-normal text-[#979799]">
                      {ti('columns.status')}
                    </th>
                    <th className="pb-3 pl-3 text-right text-[14px] font-normal text-[#979799]">
                      {ti('columns.amount')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {client.invoices.map((inv) => {
                    const displayStatus = getDisplayStatus(inv);
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => router.push(`/app/invoices/${inv.id}`)}
                        className="h-14 cursor-pointer border-b border-[#ececec] transition-colors hover:bg-[#fafafb]"
                      >
                        <td className="py-3.5 pr-4 text-[15px] font-[450] text-[#17191c] tabular-nums whitespace-nowrap">
                          <Link
                            href={`/app/invoices/${inv.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline underline-offset-4"
                          >
                            {inv.number}
                          </Link>
                        </td>
                        <td className="py-3.5 px-3 text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                          {formatDate(inv.issue_date, locale)}
                        </td>
                        <td className="py-3.5 px-3 text-[14px] text-[#777b86] tabular-nums whitespace-nowrap">
                          {formatDate(inv.due_date, locale)}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge
                            status={displayStatus}
                            label={ti(`status.${displayStatus}`)}
                          />
                        </td>
                        <td className="py-3.5 pl-3 text-right text-[15px] font-[480] text-[#17191c] tabular-nums whitespace-nowrap">
                          {formatMoney(inv.total, inv.currency, locale)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Client Dialog */}
      <ClientDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        client={client}
        defaultCurrency={defaultCurrency}
        defaultLocale={locale}
        onSuccess={() => router.refresh()}
      />

      {/* Archive Confirmation Modal */}
      <Modal
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title={t('archive')}
        description={`Archive ${displayName}? Existing invoices for this client will remain intact in your records.`}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setArchiveOpen(false)}
              disabled={archiving}
            >
              {tc('cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={handleArchive}
              loading={archiving}
            >
              {t('archive')}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[#777b86]">
          Archived clients are hidden from the active client picker when
          creating new invoices.
        </p>
      </Modal>
    </div>
  );
}
