-- Tagihin — 0002_invoices.sql
-- Clients, invoices, invoice_items, invoice_taxes, invoice_events, email_logs, next_invoice_number, RLS.

-- 1. Clients
create table if not exists clients (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references businesses(id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 160),
  company        text,
  email          text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  cc_emails      text[] not null default '{}',
  phone          text,
  address        text,
  npwp           text,
  currency       char(3) references currencies(code),
  locale         text not null default 'en' check (locale in ('en', 'id')),
  notes          text,
  archived_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists clients_business_idx
  on clients(business_id) where archived_at is null;

create index if not exists clients_search_idx
  on clients using gin (
    to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(company, '') || ' ' || coalesce(email, ''))
  );

drop trigger if exists t_clients_upd on clients;
create trigger t_clients_upd
  before update on clients
  for each row execute function set_updated_at();

-- 2. Invoices
create table if not exists invoices (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references businesses(id) on delete cascade,
  client_id          uuid not null references clients(id) on delete restrict,
  number             text not null,
  status             invoice_status not null default 'draft',
  is_overdue         boolean not null default false,
  issue_date         date not null default (now() at time zone 'Asia/Jakarta')::date,
  due_date           date not null,
  currency           char(3) not null references currencies(code),
  locale             text not null default 'en' check (locale in ('en', 'id')),
  discount_type      discount_type not null default 'none',
  discount_value     bigint not null default 0 check (discount_value >= 0),
  subtotal           bigint not null default 0,
  discount_total     bigint not null default 0,
  tax_total          bigint not null default 0,
  total              bigint not null default 0,
  amount_paid        bigint not null default 0,
  amount_due         bigint generated always as (total - amount_paid) stored,
  notes              text,
  terms              text,
  bank_account_id    uuid references bank_accounts(id) on delete set null,
  public_token       text not null unique default translate(encode(gen_random_bytes(32), 'base64'), '+/=', '-_'),
  client_snapshot    jsonb,
  business_snapshot  jsonb,
  sent_at            timestamptz,
  viewed_at          timestamptz,
  paid_at            timestamptz,
  voided_at          timestamptz,
  void_reason        text,
  last_reminded_at   timestamptz,
  pdf_path           text,
  pdf_generated_at   timestamptz,
  created_by         uuid references profiles(id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (business_id, number),
  check (due_date >= issue_date),
  check (discount_type <> 'percent' or discount_value <= 100000)
);

create index if not exists invoices_business_status_idx
  on invoices(business_id, status);

create index if not exists invoices_business_due_idx
  on invoices(business_id, due_date)
  where status in ('sent', 'viewed', 'partially_paid');

create index if not exists invoices_client_idx
  on invoices(client_id);

drop trigger if exists t_invoices_upd on invoices;
create trigger t_invoices_upd
  before update on invoices
  for each row execute function set_updated_at();

-- 3. Invoice items
create table if not exists invoice_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references invoices(id) on delete cascade,
  position     int not null,
  description  text not null check (char_length(description) between 1 and 500),
  quantity     numeric(12,3) not null default 1 check (quantity > 0),
  unit         text,
  unit_price   bigint not null check (unit_price >= 0),
  amount       bigint not null,
  unique (invoice_id, position) deferrable initially deferred
);

-- 4. Invoice taxes
create table if not exists invoice_taxes (
  id              uuid primary key default gen_random_uuid(),
  invoice_id      uuid not null references invoices(id) on delete cascade,
  tax_rate_id     uuid references tax_rates(id) on delete set null,
  name            text not null,
  rate            numeric(6,3) not null,
  is_withholding  boolean not null default false,
  amount          bigint not null default 0
);

-- 5. Invoice activity events
create table if not exists invoice_events (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  invoice_id  uuid not null references invoices(id) on delete cascade,
  type        invoice_event_type not null,
  actor_id    uuid references profiles(id),
  metadata    jsonb not null default '{}',
  created_at  timestamptz not null default now()
);

create index if not exists invoice_events_invoice_idx
  on invoice_events(invoice_id, created_at desc);

-- 6. Email logs
create table if not exists email_logs (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references businesses(id) on delete cascade,
  invoice_id           uuid references invoices(id) on delete set null,
  type                 email_type not null,
  to_email             text not null,
  cc_emails            text[] not null default '{}',
  subject              text not null,
  provider_message_id  text,
  status               text not null default 'queued',
  error                text,
  created_at           timestamptz not null default now()
);

-- 7. Race-safe sequential invoice numbering
create or replace function next_invoice_number(b uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_prefix text;
  v_seq int;
begin
  if not is_business_member(b) and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  update businesses
     set next_invoice_seq = next_invoice_seq + 1
   where id = b
   returning invoice_prefix, next_invoice_seq - 1 into v_prefix, v_seq;

  if not found then
    raise exception 'business not found';
  end if;

  return v_prefix || '-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY') || '-' || lpad(v_seq::text, 4, '0');
end $$;

-- 8. Row Level Security
alter table clients        enable row level security;
alter table invoices       enable row level security;
alter table invoice_items  enable row level security;
alter table invoice_taxes  enable row level security;
alter table invoice_events enable row level security;
alter table email_logs     enable row level security;

drop policy if exists "member access" on clients;
create policy "member access" on clients
  for all using (is_business_member(business_id)) with check (is_business_member(business_id));

drop policy if exists "member access" on invoices;
create policy "member access" on invoices
  for all using (is_business_member(business_id)) with check (is_business_member(business_id));

drop policy if exists "member access" on invoice_items;
create policy "member access" on invoice_items
  for all
  using (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)))
  with check (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)));

drop policy if exists "member access" on invoice_taxes;
create policy "member access" on invoice_taxes
  for all
  using (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)))
  with check (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)));

drop policy if exists "member read" on invoice_events;
create policy "member read" on invoice_events
  for select using (is_business_member(business_id));

drop policy if exists "member insert" on invoice_events;
create policy "member insert" on invoice_events
  for insert with check (is_business_member(business_id));

drop policy if exists "member read" on email_logs;
create policy "member read" on email_logs
  for select using (is_business_member(business_id));
