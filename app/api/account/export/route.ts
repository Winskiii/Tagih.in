import { NextResponse } from 'next/server';
import {
  getActiveContext,
  listClients,
  listInvoices,
} from '@/lib/data/repository';

import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const rl = await checkRateLimit({
      key: `acct-export:${getClientIp(request)}`,
      limit: 20,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many export requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const [ctx, clients, invoices] = await Promise.all([
      getActiveContext(),
      listClients({ includeArchived: true }),
      listInvoices({ status: 'all' }),
    ]);

    const exportedAt = new Date().toISOString();
    const dateStamp = exportedAt.slice(0, 10);

    const payload = {
      exported_at: exportedAt,
      app: 'Tagihin',
      owner: 'Winston Juliand',
      mode: ctx.isDemo ? 'demo' : 'live',
      profile: {
        id: ctx.profile.id,
        email: ctx.profile.email,
        full_name: ctx.profile.full_name,
        locale: ctx.profile.locale,
        created_at: ctx.profile.created_at,
        updated_at: ctx.profile.updated_at,
      },
      business: {
        id: ctx.business.id,
        name: ctx.business.name,
        legal_name: ctx.business.legal_name,
        email: ctx.business.email,
        phone: ctx.business.phone,
        address_line1: ctx.business.address_line1,
        address_line2: ctx.business.address_line2,
        city: ctx.business.city,
        province: ctx.business.province,
        postal_code: ctx.business.postal_code,
        country: ctx.business.country,
        npwp: ctx.business.npwp,
        default_currency: ctx.business.default_currency,
        payment_terms_days: ctx.business.payment_terms_days,
        invoice_prefix: ctx.business.invoice_prefix,
        next_invoice_seq: ctx.business.next_invoice_seq,
        default_notes: ctx.business.default_notes,
        default_terms: ctx.business.default_terms,
        online_payments_enabled: ctx.business.online_payments_enabled,
        onboarding_completed_at: ctx.business.onboarding_completed_at,
        created_at: ctx.business.created_at,
        updated_at: ctx.business.updated_at,
      },
      bank_accounts: ctx.bankAccounts.map((bank) => ({
        id: bank.id,
        bank_name: bank.bank_name,
        account_name: bank.account_name,
        account_number: bank.account_number,
        is_default: bank.is_default,
        created_at: bank.created_at,
      })),
      tax_rates: ctx.taxRates.map((tax) => ({
        id: tax.id,
        name: tax.name,
        rate: tax.rate,
        is_withholding: tax.is_withholding,
        is_default: tax.is_default,
        archived_at: tax.archived_at,
        created_at: tax.created_at,
      })),
      clients: clients.map((client) => ({
        id: client.id,
        name: client.name,
        company: client.company,
        email: client.email,
        cc_emails: client.cc_emails,
        phone: client.phone,
        address: client.address,
        npwp: client.npwp,
        currency: client.currency,
        locale: client.locale,
        notes: client.notes,
        archived_at: client.archived_at,
        invoice_count: client.invoice_count,
        total_billed: client.total_billed,
        total_paid: client.total_paid,
        total_outstanding: client.total_outstanding,
        display_currency: client.display_currency,
        created_at: client.created_at,
        updated_at: client.updated_at,
      })),
      invoices: invoices.map((inv) => ({
        id: inv.id,
        client_id: inv.client_id,
        client_name: inv.client.company
          ? `${inv.client.company} (${inv.client.name})`
          : inv.client.name,
        number: inv.number,
        status: inv.status,
        is_overdue: inv.is_overdue,
        issue_date: inv.issue_date,
        due_date: inv.due_date,
        currency: inv.currency,
        locale: inv.locale,
        discount_type: inv.discount_type,
        discount_value: inv.discount_value,
        subtotal: inv.subtotal,
        discount_total: inv.discount_total,
        tax_total: inv.tax_total,
        total: inv.total,
        amount_paid: inv.amount_paid,
        amount_due: inv.amount_due,
        notes: inv.notes,
        terms: inv.terms,
        client_snapshot: inv.client_snapshot,
        business_snapshot: inv.business_snapshot
          ? {
              name: inv.business_snapshot.name,
              legal_name: inv.business_snapshot.legal_name ?? null,
              email: inv.business_snapshot.email ?? null,
              phone: inv.business_snapshot.phone ?? null,
              address: inv.business_snapshot.address ?? null,
              npwp: inv.business_snapshot.npwp ?? null,
              bank: inv.business_snapshot.bank ?? null,
            }
          : null,
        sent_at: inv.sent_at,
        viewed_at: inv.viewed_at,
        paid_at: inv.paid_at,
        voided_at: inv.voided_at,
        void_reason: inv.void_reason,
        last_reminded_at: inv.last_reminded_at,
        created_at: inv.created_at,
        updated_at: inv.updated_at,
        items: inv.items.map((item) => ({
          id: item.id,
          position: item.position,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unit_price,
          amount: item.amount,
        })),
        taxes: inv.taxes.map((tax) => ({
          id: tax.id,
          name: tax.name,
          rate: tax.rate,
          is_withholding: tax.is_withholding,
          amount: tax.amount,
        })),
        payments: inv.payments.map((payment) => ({
          id: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          method: payment.method,
          source: payment.source,
          paid_at: payment.paid_at,
          reference: payment.reference,
          notes: payment.notes,
          provider_fee: payment.provider_fee,
          created_at: payment.created_at,
        })),
        events: inv.events.map((event) => ({
          id: event.id,
          type: event.type,
          metadata: event.metadata,
          created_at: event.created_at,
        })),
      })),
    };

    const json = JSON.stringify(payload, null, 2);
    const filename = `tagihin-data-export-${dateStamp}.json`;

    return new Response(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to export account data';
    const status = message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
