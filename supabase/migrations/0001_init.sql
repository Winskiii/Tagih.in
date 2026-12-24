-- Tagihin — 0001_init.sql
-- Extensions, enums, reference currencies, profiles, businesses, bank_accounts, tax_rates, RLS, storage buckets.

-- 1. Extensions
create extension if not exists pgcrypto;
do $$ begin
  create extension if not exists pg_cron;
exception when others then
  -- Enable pg_cron in Supabase Dashboard -> Integrations -> Cron if needed
  null;
end $$;

-- 2. Enums
do $$ begin
  create type invoice_status as enum ('draft', 'sent', 'viewed', 'partially_paid', 'paid', 'void');
exception when duplicate_object then null; end $$;

do $$ begin
  create type discount_type as enum ('none', 'percent', 'fixed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('bank_transfer', 'cash', 'qris', 'virtual_account', 'ewallet', 'card', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_source as enum ('manual', 'xendit', 'stripe');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_provider as enum ('xendit', 'stripe');
exception when duplicate_object then null; end $$;

do $$ begin
  create type link_status as enum ('pending', 'paid', 'expired', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type email_type as enum ('invoice_sent', 'invoice_reminder', 'invoice_paid_owner', 'payment_receipt');
exception when duplicate_object then null; end $$;

do $$ begin
  create type invoice_event_type as enum (
    'created',
    'updated',
    'sent',
    'reminder_sent',
    'viewed',
    'payment_recorded',
    'payment_deleted',
    'paid',
    'overdue',
    'voided',
    'link_regenerated',
    'duplicated'
  );
exception when duplicate_object then null; end $$;

-- 3. Common trigger helper: set_updated_at
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- 4. Reference: currencies
create table if not exists currencies (
  code      char(3) primary key,
  exponent  smallint not null check (exponent between 0 and 3),
  symbol    text not null,
  name      text not null
);

insert into currencies (code, exponent, symbol, name) values
  ('IDR', 0, 'Rp', 'Indonesian Rupiah'),
  ('USD', 2, '$',  'US Dollar'),
  ('SGD', 2, 'S$', 'Singapore Dollar'),
  ('EUR', 2, '€',  'Euro'),
  ('AUD', 2, 'A$', 'Australian Dollar')
on conflict (code) do nothing;

-- 5. Profiles (1:1 with auth.users)
create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  avatar_url  text,
  locale      text not null default 'en' check (locale in ('en', 'id')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists t_profiles_upd on profiles;
create trigger t_profiles_upd
  before update on profiles
  for each row execute function set_updated_at();

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 6. Businesses (one per owner in MVP; team-ready)
create table if not exists businesses (
  id                        uuid primary key default gen_random_uuid(),
  owner_id                  uuid not null references profiles(id) on delete cascade,
  name                      text not null check (char_length(name) between 1 and 120),
  legal_name                text,
  email                     text,
  phone                     text,
  address_line1             text,
  address_line2             text,
  city                      text,
  province                  text,
  postal_code               text,
  country                   char(2) not null default 'ID',
  npwp                      text check (npwp is null or npwp ~ '^[0-9.\-]{15,20}$'),
  logo_path                 text,
  default_currency          char(3) not null default 'IDR' references currencies(code),
  payment_terms_days        int not null default 14 check (payment_terms_days between 0 and 365),
  invoice_prefix            text not null default 'INV' check (invoice_prefix ~ '^[A-Z0-9\-]{1,10}$'),
  next_invoice_seq          int not null default 1,
  default_notes             text,
  default_terms             text,
  online_payments_enabled   boolean not null default true,
  onboarding_completed_at   timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (owner_id)
);

drop trigger if exists t_businesses_upd on businesses;
create trigger t_businesses_upd
  before update on businesses
  for each row execute function set_updated_at();

-- 7. Membership helper (owner-only in MVP; extend with business_members later)
create or replace function is_business_member(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from businesses where id = b and owner_id = auth.uid());
$$;

-- 8. Bank accounts
create table if not exists bank_accounts (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  bank_name       text not null,
  account_name    text not null,
  account_number  text not null,
  is_default      boolean not null default false,
  created_at      timestamptz not null default now()
);

create unique index if not exists bank_accounts_one_default
  on bank_accounts(business_id) where is_default;

-- 9. Tax rates
create table if not exists tax_rates (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  name            text not null,
  rate            numeric(6,3) not null check (rate >= 0 and rate <= 100),
  is_withholding  boolean not null default false,
  is_default      boolean not null default false,
  archived_at     timestamptz,
  created_at      timestamptz not null default now()
);

-- 10. Row Level Security
alter table currencies    enable row level security;
alter table profiles      enable row level security;
alter table businesses    enable row level security;
alter table bank_accounts enable row level security;
alter table tax_rates     enable row level security;

drop policy if exists "read currencies" on currencies;
create policy "read currencies" on currencies
  for select using (true);

drop policy if exists "own profile" on profiles;
create policy "own profile" on profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "own business" on businesses;
create policy "own business" on businesses
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "member access" on bank_accounts;
create policy "member access" on bank_accounts
  for all using (is_business_member(business_id)) with check (is_business_member(business_id));

drop policy if exists "member access" on tax_rates;
create policy "member access" on tax_rates
  for all using (is_business_member(business_id)) with check (is_business_member(business_id));

-- 11. Storage buckets (private)
insert into storage.buckets (id, name, public)
values
  ('logos', 'logos', false),
  ('invoice-pdfs', 'invoice-pdfs', false)
on conflict (id) do nothing;

drop policy if exists "logos member access" on storage.objects;
create policy "logos member access" on storage.objects
  for all
  using (
    bucket_id = 'logos'
    and is_business_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'logos'
    and is_business_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "invoice-pdfs member read" on storage.objects;
create policy "invoice-pdfs member read" on storage.objects
  for select
  using (
    bucket_id = 'invoice-pdfs'
    and is_business_member(((storage.foldername(name))[1])::uuid)
  );
