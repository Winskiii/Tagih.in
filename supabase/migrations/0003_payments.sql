-- Tagihin — 0003_payments.sql
-- Payment links, payments, webhook events, payment triggers, apply_online_payment, mark_overdue_invoices, dashboard RPCs, RLS.

-- 1. Payment links
create table if not exists payment_links (
  id            uuid primary key default gen_random_uuid(),
  invoice_id    uuid not null references invoices(id) on delete cascade,
  provider      payment_provider not null,
  external_id   text not null unique,
  provider_ref  text,
  url           text not null,
  amount        bigint not null,
  currency      char(3) not null references currencies(code),
  status        link_status not null default 'pending',
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now()
);

create index if not exists payment_links_active_idx
  on payment_links(invoice_id) where status = 'pending';

-- 2. Payments
create table if not exists payments (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references businesses(id) on delete cascade,
  invoice_id       uuid not null references invoices(id) on delete cascade,
  payment_link_id  uuid references payment_links(id) on delete set null,
  amount           bigint not null check (amount > 0),
  currency         char(3) not null references currencies(code),
  method           payment_method not null,
  source           payment_source not null default 'manual',
  paid_at          timestamptz not null default now(),
  reference        text,
  notes            text,
  provider_fee     bigint,
  created_by       uuid references profiles(id),
  created_at       timestamptz not null default now()
);

create index if not exists payments_invoice_idx
  on payments(invoice_id);

create index if not exists payments_business_paid_idx
  on payments(business_id, paid_at);

-- 3. Payment webhook events (idempotency + audit; service role only)
create table if not exists payment_events (
  id            uuid primary key default gen_random_uuid(),
  provider      payment_provider not null,
  event_id      text not null,
  event_type    text not null,
  payload       jsonb not null,
  processed_at  timestamptz,
  error         text,
  received_at   timestamptz not null default now(),
  unique (provider, event_id)
);

-- 4. Recalculate paid amount + invoice status on payment changes
create or replace function recalc_invoice_payment_state(inv uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_paid bigint;
  v_total bigint;
  v_status invoice_status;
begin
  select coalesce(sum(amount), 0) into v_paid from payments where invoice_id = inv;
  select total, status into v_total, v_status from invoices where id = inv for update;

  if not found or v_status = 'void' then
    return;
  end if;

  update invoices set
    amount_paid = v_paid,
    status = case
      when v_paid >= v_total and v_total > 0 then 'paid'::invoice_status
      when v_paid > 0 then 'partially_paid'::invoice_status
      when v_status in ('paid', 'partially_paid') then
        coalesce(case when viewed_at is not null then 'viewed' end, 'sent')::invoice_status
      else v_status
    end,
    paid_at = case
      when v_paid >= v_total and v_total > 0 then coalesce(paid_at, now())
      else null
    end,
    is_overdue = case
      when v_paid >= v_total then false
      else is_overdue
    end
  where id = inv;
end $$;

create or replace function trg_payments_changed() returns trigger
language plpgsql as $$
begin
  perform recalc_invoice_payment_state(coalesce(new.invoice_id, old.invoice_id));
  return null;
end $$;

drop trigger if exists t_payments_changed on payments;
create trigger t_payments_changed
  after insert or update or delete on payments
  for each row execute function trg_payments_changed();

-- 5. Apply an online payment atomically (called by webhook with service role)
create or replace function apply_online_payment(
  p_provider payment_provider,
  p_external_id text,
  p_amount bigint,
  p_currency char(3),
  p_method payment_method,
  p_reference text,
  p_paid_at timestamptz
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_link payment_links;
  v_payment_id uuid;
  v_business uuid;
begin
  select * into v_link from payment_links where external_id = p_external_id for update;
  if not found then
    raise exception 'unknown payment link %', p_external_id;
  end if;
  if v_link.status = 'paid' then
    return null; -- idempotent
  end if;
  if v_link.currency <> p_currency then
    raise exception 'currency mismatch';
  end if;

  select business_id into v_business from invoices where id = v_link.invoice_id;

  insert into payments (
    business_id, invoice_id, payment_link_id, amount, currency, method, source, paid_at, reference
  )
  values (
    v_business, v_link.invoice_id, v_link.id, p_amount, p_currency, p_method,
    p_provider::text::payment_source, p_paid_at, p_reference
  )
  returning id into v_payment_id;

  update payment_links set status = 'paid' where id = v_link.id;

  insert into invoice_events (business_id, invoice_id, type, metadata)
  values (
    v_business,
    v_link.invoice_id,
    'payment_recorded',
    jsonb_build_object('payment_id', v_payment_id, 'provider', p_provider, 'amount', p_amount)
  );

  return v_payment_id;
end $$;

-- 6. Daily overdue job (pg_cron, 00:05 WIB = 17:05 UTC)
create or replace function mark_overdue_invoices() returns int
language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  with upd as (
    update invoices
       set is_overdue = true
     where status in ('sent', 'viewed', 'partially_paid')
       and due_date < (now() at time zone 'Asia/Jakarta')::date
       and is_overdue = false
    returning id, business_id
  ), ev as (
    insert into invoice_events (business_id, invoice_id, type)
    select business_id, id, 'overdue' from upd
  )
  select count(*) into n from upd;
  return n;
end $$;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule('mark-overdue', '5 17 * * *', $$select mark_overdue_invoices()$$);
  end if;
exception when others then
  -- pg_cron may not be enabled in some local environments
  null;
end $$;

-- 7. Dashboard RPCs
create or replace function get_dashboard_summary(b uuid, p_currency char(3))
returns table (
  outstanding bigint,
  overdue bigint,
  paid_this_month bigint,
  avg_days_to_pay numeric,
  open_count int,
  overdue_count int
)
language sql stable security invoker as $$
  select
    coalesce(sum(amount_due) filter (where status in ('sent', 'viewed', 'partially_paid') and not is_overdue_now), 0)::bigint,
    coalesce(sum(amount_due) filter (where is_overdue_now), 0)::bigint,
    (
      select coalesce(sum(p.amount), 0)::bigint
        from payments p
       where p.business_id = b
         and p.currency = p_currency
         and p.paid_at >= date_trunc('month', now() at time zone 'Asia/Jakarta')
    ),
    (
      select avg(extract(epoch from (i2.paid_at - i2.sent_at)) / 86400)::numeric(6,1)
        from invoices i2
       where i2.business_id = b
         and i2.status = 'paid'
         and i2.sent_at is not null
         and i2.paid_at is not null
         and i2.paid_at > now() - interval '90 days'
    ),
    count(*) filter (where status in ('sent', 'viewed', 'partially_paid'))::int,
    count(*) filter (where is_overdue_now)::int
  from (
    select
      *,
      (
        status in ('sent', 'viewed', 'partially_paid')
        and due_date < (now() at time zone 'Asia/Jakarta')::date
      ) as is_overdue_now
    from invoices
    where business_id = b
      and currency = p_currency
  ) i;
$$;

create or replace function get_monthly_revenue(b uuid, p_currency char(3), p_months int default 6)
returns table (month date, amount bigint)
language sql stable security invoker as $$
  select
    gs::date as month,
    coalesce(sum(p.amount), 0)::bigint as amount
  from generate_series(
    date_trunc('month', now() at time zone 'Asia/Jakarta') - make_interval(months => p_months - 1),
    date_trunc('month', now() at time zone 'Asia/Jakarta'),
    interval '1 month'
  ) gs
  left join payments p
    on p.business_id = b
   and p.currency = p_currency
   and date_trunc('month', p.paid_at at time zone 'Asia/Jakarta') = gs
  group by gs
  order by gs;
$$;

-- 8. Row Level Security
alter table payment_links  enable row level security;
alter table payments       enable row level security;
alter table payment_events enable row level security; -- no policies: service role only

drop policy if exists "member read" on payment_links;
create policy "member read" on payment_links
  for select
  using (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)));

drop policy if exists "member access" on payments;
create policy "member access" on payments
  for all using (is_business_member(business_id)) with check (is_business_member(business_id));
