'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { createClientAction, updateClientAction } from '@/app/actions/clients';
import type { Client, CurrencyCode, Locale } from '@/lib/types';

export interface ClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client?: Client | null;
  defaultCurrency?: CurrencyCode;
  defaultLocale?: Locale;
  onSuccess?: (client: Client) => void;
}

const CURRENCIES: CurrencyCode[] = ['IDR', 'USD', 'SGD', 'EUR', 'AUD'];

export function ClientDialog({
  open,
  onOpenChange,
  client,
  defaultLocale = 'en',
  onSuccess,
}: ClientDialogProps) {
  const t = useTranslations('clients');
  const tc = useTranslations('common');
  const { toast } = useToast();

  const isEdit = Boolean(client);

  const [name, setName] = React.useState('');
  const [company, setCompany] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [ccEmails, setCcEmails] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [address, setAddress] = React.useState('');
  const [npwp, setNpwp] = React.useState('');
  const [currency, setCurrency] = React.useState<string>('');
  const [locale, setLocale] = React.useState<Locale>(defaultLocale);
  const [notes, setNotes] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    if (client) {
      setName(client.name);
      setCompany(client.company ?? '');
      setEmail(client.email ?? '');
      setCcEmails((client.cc_emails ?? []).join(', '));
      setPhone(client.phone ?? '');
      setAddress(client.address ?? '');
      setNpwp(client.npwp ?? '');
      setCurrency(client.currency ?? '');
      setLocale(client.locale ?? defaultLocale);
      setNotes(client.notes ?? '');
    } else {
      setName('');
      setCompany('');
      setEmail('');
      setCcEmails('');
      setPhone('');
      setAddress('');
      setNpwp('');
      setCurrency('');
      setLocale(defaultLocale);
      setNotes('');
    }
    setError(null);
  }, [open, client, defaultLocale]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Client name is required.');
      return;
    }

    const parsedCc = ccEmails
      .split(/[,;\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        company: company.trim() || null,
        email: email.trim() || null,
        cc_emails: parsedCc,
        phone: phone.trim() || null,
        address: address.trim() || null,
        npwp: npwp.trim() || null,
        currency: (currency ? currency : null) as CurrencyCode | null,
        locale,
        notes: notes.trim() || null,
      };

      const res = client
        ? await updateClientAction(client.id, payload)
        : await createClientAction(payload);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      toast({
        variant: 'success',
        title: isEdit ? 'Client updated' : 'Client added',
        description: res.data.company || res.data.name,
      });
      onSuccess?.(res.data);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t('editClient') : t('newClient')}
      className="max-w-[580px]"
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {tc('cancel')}
          </Button>
          <Button
            type="submit"
            form="client-dialog-form"
            variant="primary"
            loading={submitting}
          >
            {tc('save')}
          </Button>
        </>
      }
    >
      <form id="client-dialog-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3.5 py-2.5 text-[14px] text-[#5d2a1a]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label={`${t('name')} *`}
            placeholder="Budi Santoso"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
          <Input
            label={t('company')}
            placeholder="PT Kopi Nusantara"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            type="email"
            label={t('email')}
            placeholder="finance@company.co.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label={t('phone')}
            placeholder="+62 812 3456 7890"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <Input
          label="CC emails"
          placeholder="accounting@company.co.id, founder@company.co.id"
          hint="Separate multiple addresses with commas."
          value={ccEmails}
          onChange={(e) => setCcEmails(e.target.value)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label={t('npwp')}
            placeholder="01.234.567.8-012.000"
            value={npwp}
            onChange={(e) => setNpwp(e.target.value)}
          />
          <Select
            label={t('currency')}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option value="">Business default</option>
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </Select>
          <Select
            label={t('locale')}
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
          >
            <option value="en">English</option>
            <option value="id">Bahasa Indonesia</option>
          </Select>
        </div>

        <Textarea
          label={t('address')}
          rows={2}
          placeholder="Jl. Kemang Raya No. 18, Jakarta Selatan"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />

        <Textarea
          label={t('notes')}
          rows={2}
          placeholder="Internal billing preferences or PO instructions…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Modal>
  );
}
