-- Tagihin — 0004_guest_invoices.sql
-- Instant no-signup Guest Invoices table, indexes, RLS, and updated_at trigger.

create table if not exists guest_invoices (
  id                  uuid primary key default gen_random_uuid(),
  public_token        text not null unique,
  number              text not null,
  issue_date          date not null,
  due_date            date not null,
  currency            char(3) not null default 'IDR',
  locale              text not null default 'en' check (locale in ('en', 'id')),
  discount_type       text not null default 'none' check (discount_type in ('none', 'percent', 'fixed')),
  discount_value      bigint not null default 0 check (discount_value >= 0),
  subtotal            bigint not null default 0,
  discount_total      bigint not null default 0,
  tax_total           bigint not null default 0,
  total               bigint not null default 0,
  notes               text,
  terms               text,
  business_snapshot   jsonb not null,
  client_snapshot     jsonb not null,
  items               jsonb not null,
  taxes               jsonb not null default '[]'::jsonb,
  age_confirmed       boolean not null default true,
  claimed_by_user_id  uuid references auth.users(id) on delete set null,
  claimed_invoice_id  uuid references invoices(id) on delete set null,
  claimed_at          timestamptz,
  creator_ip_hash     text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (due_date >= issue_date),
  check (discount_type <> 'percent' or discount_value <= 100000)
);

create index if not exists guest_invoices_public_token_idx
  on guest_invoices(public_token);

create index if not exists guest_invoices_created_at_idx
  on guest_invoices(created_at desc);

create index if not exists guest_invoices_claimed_by_user_idx
  on guest_invoices(claimed_by_user_id);

-- Row Level Security: no public anon policies; accessed strictly via service-role admin client in validated API routes.
alter table guest_invoices enable row level security;

drop trigger if exists t_guest_invoices_upd on guest_invoices;
create trigger t_guest_invoices_upd
  before update on guest_invoices
  for each row execute function set_updated_at();
