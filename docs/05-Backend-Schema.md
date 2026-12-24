# Tagihin — Backend Schema

![Entity relationship diagram](./05-Backend-Schema.png)

| Field | Value |
|---|---|
| Product | **Tagihin™ — Built by Winston Juliand** |
| Version | 1.1 |
| Date | 24 December 2026 |
| Database | Supabase Postgres 15 (`tagihin-prod` — Auth, Storage, RLS, pg_cron) + local Demo Mode fallback (`lib/demo-store.ts`) |
| Related | [TRD](./02-TRD.md) · [App Flow](./03-App-Flow.md) · [Implementation Plan](./06-Implementation-Plan.md) |

---

## 1. Conventions
- Primary keys: `uuid default gen_random_uuid()`.
- Timestamps: `timestamptz`, `created_at default now()`, `updated_at` maintained by trigger `set_updated_at()`.
- **Money:** `bigint` in **minor units** of the row's `currency` (IDR exponent 0, USD/SGD/EUR/AUD exponent 2).
- Quantities: `numeric(12,3)`. Rates: `numeric(6,3)` percent (e.g. `11.000`).
- Business scoping: every tenant table has `business_id`; RLS uses `is_business_member(business_id)`.
- Soft delete: `archived_at` for clients; invoices are never deleted once sent (void instead). Drafts can be hard-deleted. Account deletion (`POST /api/account/delete`) cascades cleanly via `on delete cascade` from `auth.users` / `profiles` / `businesses`.
- Dates are calendar dates in `Asia/Jakarta`.

## 2. Entity relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  PROFILES ||--o{ BUSINESSES : owns
  BUSINESSES ||--o{ BANK_ACCOUNTS : has
  BUSINESSES ||--o{ TAX_RATES : defines
  BUSINESSES ||--o{ CLIENTS : bills
  BUSINESSES ||--o{ INVOICES : issues
  CLIENTS ||--o{ INVOICES : receives
  INVOICES ||--|{ INVOICE_ITEMS : contains
  INVOICES ||--o{ INVOICE_TAXES : applies
  TAX_RATES ||--o{ INVOICE_TAXES : "copied into"
  INVOICES ||--o{ PAYMENTS : "paid by"
  INVOICES ||--o{ PAYMENT_LINKS : "pay via"
  PAYMENT_LINKS ||--o{ PAYMENTS : settles
  INVOICES ||--o{ INVOICE_EVENTS : logs
  INVOICES ||--o{ EMAIL_LOGS : "emailed"
  CURRENCIES ||--o{ INVOICES : "denominated in"

  PROFILES { uuid id PK "= auth.users.id" text full_name text locale }
  BUSINESSES { uuid id PK uuid owner_id FK text name text npwp char default_currency int payment_terms_days text invoice_prefix int next_invoice_seq bool online_payments_enabled }
  BANK_ACCOUNTS { uuid id PK uuid business_id FK text bank_name text account_name text account_number bool is_default }
  TAX_RATES { uuid id PK uuid business_id FK text name numeric rate bool is_withholding bool is_default }
  CLIENTS { uuid id PK uuid business_id FK text name text email text_arr cc_emails char currency timestamptz archived_at }
  INVOICES { uuid id PK uuid business_id FK uuid client_id FK text number invoice_status status date issue_date date due_date char currency bigint subtotal bigint discount_total bigint tax_total bigint total bigint amount_paid bigint amount_due bool is_overdue text public_token jsonb client_snapshot jsonb business_snapshot }
  INVOICE_ITEMS { uuid id PK uuid invoice_id FK int position text description numeric quantity bigint unit_price bigint amount }
  INVOICE_TAXES { uuid id PK uuid invoice_id FK uuid tax_rate_id FK text name numeric rate bool is_withholding bigint amount }
  PAYMENTS { uuid id PK uuid invoice_id FK uuid payment_link_id FK bigint amount char currency payment_method method payment_source source timestamptz paid_at text reference }
  PAYMENT_LINKS { uuid id PK uuid invoice_id FK payment_provider provider text external_id text url bigint amount link_status status timestamptz expires_at }
  PAYMENT_EVENTS { uuid id PK payment_provider provider text event_id jsonb payload timestamptz processed_at }
  INVOICE_EVENTS { uuid id PK uuid invoice_id FK invoice_event_type type uuid actor_id jsonb metadata }
  EMAIL_LOGS { uuid id PK uuid invoice_id FK email_type type text to_email text provider_message_id text status }
  CURRENCIES { char code PK smallint exponent text symbol }
```

## 3. Enums

```sql
create extension if not exists pgcrypto;   -- gen_random_bytes (enabled by default on Supabase)
create extension if not exists pg_cron;    -- daily overdue job

create type invoice_status     as enum ('draft','sent','viewed','partially_paid','paid','void');
create type discount_type      as enum ('none','percent','fixed');
create type payment_method     as enum ('bank_transfer','cash','qris','virtual_account','ewallet','card','other');
create type payment_source     as enum ('manual','xendit','stripe');
create type payment_provider   as enum ('xendit','stripe');
create type link_status        as enum ('pending','paid','expired','failed');
create type email_type         as enum ('invoice_sent','invoice_reminder','invoice_paid_owner','payment_receipt');
create type invoice_event_type as enum ('created','updated','sent','reminder_sent','viewed','payment_recorded',
                                        'payment_deleted','paid','overdue','voided','link_regenerated','duplicated');
```

## 4. Tables (DDL)

```sql
-- 4.1 Reference
create table currencies (
  code      char(3) primary key,
  exponent  smallint not null check (exponent between 0 and 3),
  symbol    text not null,
  name      text not null
);
insert into currencies values
  ('IDR',0,'Rp','Indonesian Rupiah'),
  ('USD',2,'$','US Dollar'),
  ('SGD',2,'S$','Singapore Dollar'),
  ('EUR',2,'€','Euro'),
  ('AUD',2,'A$','Australian Dollar');

-- 4.2 Users
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  avatar_url  text,
  locale      text not null default 'en' check (locale in ('en','id')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 4.3 Business (one per owner in v1.1; team-ready)
create table businesses (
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
  logo_path                 text,                                  -- storage: logos/{business_id}/logo.png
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
  unique (owner_id)                                               -- v1.1: one business per user
);

create table bank_accounts (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  bank_name       text not null,          -- e.g. 'BCA'
  account_name    text not null,
  account_number  text not null,
  is_default      boolean not null default false,
  created_at      timestamptz not null default now()
);
create unique index bank_accounts_one_default on bank_accounts(business_id) where is_default;

create table tax_rates (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  name            text not null,                           -- 'PPN 11%', 'PPh 23'
  rate            numeric(6,3) not null check (rate >= 0 and rate <= 100),
  is_withholding  boolean not null default false,          -- true = subtract from total
  is_default      boolean not null default false,          -- auto-applied on new invoices
  archived_at     timestamptz,
  created_at      timestamptz not null default now()
);

-- 4.4 Clients
create table clients (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references businesses(id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 160),
  company        text,
  email          text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  cc_emails      text[] not null default '{}',
  phone          text,                                     -- used for WhatsApp wa.me sharing
  address        text,
  npwp           text,
  currency       char(3) references currencies(code),     -- null = business default
  locale         text not null default 'en' check (locale in ('en','id')),   -- language for emails/public page/WhatsApp
  notes          text,
  archived_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index clients_business_idx on clients(business_id) where archived_at is null;
create index clients_search_idx on clients using gin (to_tsvector('simple', coalesce(name,'')||' '||coalesce(company,'')||' '||coalesce(email,'')));

-- 4.5 Invoices
create table invoices (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references businesses(id) on delete cascade,
  client_id          uuid not null references clients(id) on delete restrict,
  number             text not null,
  status             invoice_status not null default 'draft',
  is_overdue         boolean not null default false,          -- persisted daily by cron; UI also derives
  issue_date         date not null default (now() at time zone 'Asia/Jakarta')::date,
  due_date           date not null,
  currency           char(3) not null references currencies(code),
  locale             text not null default 'en' check (locale in ('en','id')),
  discount_type      discount_type not null default 'none',
  discount_value     bigint not null default 0 check (discount_value >= 0),  -- percent ×1000 or minor units
  subtotal           bigint not null default 0,
  discount_total     bigint not null default 0,
  tax_total          bigint not null default 0,              -- additive − withholding
  total              bigint not null default 0,
  amount_paid        bigint not null default 0,
  amount_due         bigint generated always as (total - amount_paid) stored,
  notes              text,
  terms              text,
  bank_account_id    uuid references bank_accounts(id) on delete set null,
  public_token       text not null unique default translate(encode(gen_random_bytes(32), 'base64'), '+/=', '-_'),  -- base64url, 43 chars
  client_snapshot    jsonb,                                  -- frozen on send
  business_snapshot  jsonb,                                  -- frozen on send (name, address, npwp, logo)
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
create index invoices_business_status_idx on invoices(business_id, status);
create index invoices_business_due_idx    on invoices(business_id, due_date) where status in ('sent','viewed','partially_paid');
create index invoices_client_idx          on invoices(client_id);
```

> [!NOTE]
> `public_token` is 256-bit random, base64url (requires `pgcrypto`, enabled by default on Supabase). Percent discounts are stored ×1000 (e.g. 12.5% → `12500`) to stay integer.

```sql
create table invoice_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references invoices(id) on delete cascade,
  position     int not null,
  description  text not null check (char_length(description) between 1 and 500),
  quantity     numeric(12,3) not null default 1 check (quantity > 0),
  unit         text,                                    -- 'hour', 'pcs' (optional)
  unit_price   bigint not null check (unit_price >= 0),
  amount       bigint not null,                         -- round_half_up(quantity × unit_price)
  unique (invoice_id, position) deferrable initially deferred
);

create table invoice_taxes (
  id              uuid primary key default gen_random_uuid(),
  invoice_id      uuid not null references invoices(id) on delete cascade,
  tax_rate_id     uuid references tax_rates(id) on delete set null,
  name            text not null,                         -- copied so history is stable
  rate            numeric(6,3) not null,
  is_withholding  boolean not null default false,        -- split into PPN vs PPh columns on CSV export
  amount          bigint not null default 0
);

-- 4.6 Payments
create table payment_links (
  id            uuid primary key default gen_random_uuid(),
  invoice_id    uuid not null references invoices(id) on delete cascade,
  provider      payment_provider not null,
  external_id   text not null unique,                    -- our external_id sent to provider
  provider_ref  text,                                    -- Xendit invoice id / Stripe session id
  url           text not null,
  amount        bigint not null,
  currency      char(3) not null references currencies(code),
  status        link_status not null default 'pending',
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now()
);
create index payment_links_active_idx on payment_links(invoice_id) where status = 'pending';

create table payments (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references businesses(id) on delete cascade,
  invoice_id       uuid not null references invoices(id) on delete cascade,
  payment_link_id  uuid references payment_links(id) on delete set null,
  amount           bigint not null check (amount > 0),
  currency         char(3) not null references currencies(code),
  method           payment_method not null,
  source           payment_source not null default 'manual',
  paid_at          timestamptz not null default now(),
  reference        text,                                  -- bank ref / provider payment id
  notes            text,
  provider_fee     bigint,                                -- informational
  created_by       uuid references profiles(id),
  created_at       timestamptz not null default now()
);
create index payments_invoice_idx on payments(invoice_id);
create index payments_business_paid_idx on payments(business_id, paid_at);

create table payment_events (                             -- webhook idempotency + audit
  id            uuid primary key default gen_random_uuid(),
  provider      payment_provider not null,
  event_id      text not null,                            -- Xendit callback id / Stripe event id
  event_type    text not null,
  payload       jsonb not null,
  processed_at  timestamptz,
  error         text,
  received_at   timestamptz not null default now(),
  unique (provider, event_id)
);

-- 4.7 Activity & email
create table invoice_events (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  invoice_id  uuid not null references invoices(id) on delete cascade,
  type        invoice_event_type not null,
  actor_id    uuid references profiles(id),               -- null = payer/system
  metadata    jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index invoice_events_invoice_idx on invoice_events(invoice_id, created_at desc);

create table email_logs (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references businesses(id) on delete cascade,
  invoice_id           uuid references invoices(id) on delete set null,
  type                 email_type not null,
  to_email             text not null,
  cc_emails            text[] not null default '{}',
  subject              text not null,
  provider_message_id  text,
  status               text not null default 'queued',    -- queued | sent | delivered | bounced | failed
  error                text,
  created_at           timestamptz not null default now()
);
```

## 5. Functions & triggers

```sql
-- 5.1 updated_at
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles_upd   before update on profiles   for each row execute function set_updated_at();
create trigger t_businesses_upd before update on businesses for each row execute function set_updated_at();
create trigger t_clients_upd    before update on clients    for each row execute function set_updated_at();
create trigger t_invoices_upd   before update on invoices   for each row execute function set_updated_at();

-- 5.2 Auto-create profile on sign-up
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- 5.3 Membership helper (owner-only in v1.1; extend with business_members in v2)
create or replace function is_business_member(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from businesses where id = b and owner_id = auth.uid());
$$;

-- 5.4 Invoice number (race-safe)
create or replace function next_invoice_number(b uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_prefix text; v_seq int;
begin
  if not is_business_member(b) and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;
  update businesses set next_invoice_seq = next_invoice_seq + 1
   where id = b returning invoice_prefix, next_invoice_seq - 1 into v_prefix, v_seq;
  return v_prefix || '-' || to_char(now() at time zone 'Asia/Jakarta','YYYY') || '-' || lpad(v_seq::text, 4, '0');
end $$;

-- 5.5 Recalculate paid amount + status after payment changes
create or replace function recalc_invoice_payment_state(inv uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_paid bigint; v_total bigint; v_status invoice_status;
begin
  select coalesce(sum(amount),0) into v_paid from payments where invoice_id = inv;
  select total, status into v_total, v_status from invoices where id = inv for update;
  if v_status = 'void' then return; end if;
  update invoices set
    amount_paid = v_paid,
    status = case
      when v_paid >= v_total and v_total > 0 then 'paid'
      when v_paid > 0 then 'partially_paid'
      when v_status in ('paid','partially_paid') then coalesce(case when viewed_at is not null then 'viewed' end, 'sent')::invoice_status
      else v_status end,
    paid_at = case when v_paid >= v_total and v_total > 0 then coalesce(paid_at, now()) else null end,
    is_overdue = case when v_paid >= v_total then false else is_overdue end
  where id = inv;
end $$;

create or replace function trg_payments_changed() returns trigger language plpgsql as $$
begin
  perform recalc_invoice_payment_state(coalesce(new.invoice_id, old.invoice_id));
  return null;
end $$;
create trigger t_payments_changed after insert or update or delete on payments
  for each row execute function trg_payments_changed();

-- 5.6 Apply an online payment atomically (called by webhook with service role)
create or replace function apply_online_payment(
  p_provider payment_provider, p_external_id text, p_amount bigint, p_currency char(3),
  p_method payment_method, p_reference text, p_paid_at timestamptz
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_link payment_links; v_payment_id uuid; v_business uuid;
begin
  select * into v_link from payment_links where external_id = p_external_id for update;
  if not found then raise exception 'unknown payment link %', p_external_id; end if;
  if v_link.status = 'paid' then return null; end if;               -- idempotent
  if v_link.currency <> p_currency then raise exception 'currency mismatch'; end if;
  select business_id into v_business from invoices where id = v_link.invoice_id;

  insert into payments (business_id, invoice_id, payment_link_id, amount, currency, method, source, paid_at, reference)
  values (v_business, v_link.invoice_id, v_link.id, p_amount, p_currency, p_method, p_provider::text::payment_source, p_paid_at, p_reference)
  returning id into v_payment_id;

  update payment_links set status = 'paid' where id = v_link.id;
  insert into invoice_events (business_id, invoice_id, type, metadata)
  values (v_business, v_link.invoice_id, 'payment_recorded',
          jsonb_build_object('payment_id', v_payment_id, 'provider', p_provider, 'amount', p_amount));
  return v_payment_id;
end $$;

-- 5.7 Daily overdue job (pg_cron, 00:05 WIB = 17:05 UTC)
create or replace function mark_overdue_invoices() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with upd as (
    update invoices set is_overdue = true
     where status in ('sent','viewed','partially_paid')
       and due_date < (now() at time zone 'Asia/Jakarta')::date
       and is_overdue = false
    returning id, business_id
  ), ev as (
    insert into invoice_events (business_id, invoice_id, type) select business_id, id, 'overdue' from upd
  )
  select count(*) into n from upd;
  return n;
end $$;
select cron.schedule('mark-overdue', '5 17 * * *', $$select mark_overdue_invoices()$$);
```

### 5.8 Dashboard RPC

```sql
create or replace function get_dashboard_summary(b uuid, p_currency char(3))
returns table (
  outstanding bigint, overdue bigint, paid_this_month bigint,
  avg_days_to_pay numeric, open_count int, overdue_count int
) language sql stable security invoker as $$
  select
    coalesce(sum(amount_due) filter (where status in ('sent','viewed','partially_paid') and not is_overdue_now), 0)::bigint,
    coalesce(sum(amount_due) filter (where is_overdue_now), 0)::bigint,
    (select coalesce(sum(p.amount),0)::bigint from payments p
      where p.business_id = b and p.currency = p_currency
        and p.paid_at >= date_trunc('month', now() at time zone 'Asia/Jakarta')),
    (select avg(extract(epoch from (i2.paid_at - i2.sent_at))/86400)::numeric(6,1) from invoices i2
      where i2.business_id = b and i2.status = 'paid' and i2.paid_at > now() - interval '90 days'),
    count(*) filter (where status in ('sent','viewed','partially_paid'))::int,
    count(*) filter (where is_overdue_now)::int
  from (
    select *, (status in ('sent','viewed','partially_paid')
               and due_date < (now() at time zone 'Asia/Jakarta')::date) as is_overdue_now
    from invoices where business_id = b and currency = p_currency
  ) i;
$$;

create or replace function get_monthly_revenue(b uuid, p_currency char(3), p_months int default 6)
returns table (month date, amount bigint) language sql stable security invoker as $$
  select gs::date as month, coalesce(sum(p.amount),0)::bigint
  from generate_series(date_trunc('month', now() at time zone 'Asia/Jakarta') - make_interval(months => p_months - 1),
                       date_trunc('month', now() at time zone 'Asia/Jakarta'), interval '1 month') gs
  left join payments p on p.business_id = b and p.currency = p_currency
       and date_trunc('month', p.paid_at at time zone 'Asia/Jakarta') = gs
  group by gs order by gs;
$$;
```

## 6. Row Level Security

```sql
alter table profiles        enable row level security;
alter table businesses      enable row level security;
alter table bank_accounts   enable row level security;
alter table tax_rates       enable row level security;
alter table clients         enable row level security;
alter table invoices        enable row level security;
alter table invoice_items   enable row level security;
alter table invoice_taxes   enable row level security;
alter table payments        enable row level security;
alter table payment_links   enable row level security;
alter table payment_events  enable row level security;   -- no policies: service role only
alter table invoice_events  enable row level security;
alter table email_logs      enable row level security;
alter table currencies      enable row level security;

create policy "read currencies" on currencies for select using (true);

create policy "own profile" on profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

create policy "own business" on businesses for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Same pattern for every business-scoped table:
create policy "member access" on bank_accounts  for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy "member access" on tax_rates      for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy "member access" on clients        for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy "member access" on invoices       for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy "member access" on payments       for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy "member read"   on invoice_events for select using (is_business_member(business_id));
create policy "member insert" on invoice_events for insert with check (is_business_member(business_id));
create policy "member read"   on email_logs     for select using (is_business_member(business_id));

-- Child tables via parent invoice
create policy "member access" on invoice_items for all
  using (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)))
  with check (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)));
create policy "member access" on invoice_taxes for all
  using (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)))
  with check (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)));
create policy "member read" on payment_links for select
  using (exists (select 1 from invoices i where i.id = invoice_id and is_business_member(i.business_id)));
```

**Public invoice access** never uses RLS bypass from the browser. The server route `/i/[token]` uses the service-role client and selects strictly `where public_token = $1 and status <> 'draft'`, returning a whitelisted DTO (no internal ids beyond what's needed).

## 7. Storage buckets

| Bucket | Public | Path | Policy |
|---|---|---|---|
| `logos` | No (signed URLs, 1 h) | `{business_id}/logo.{ext}` | Members read/write own folder: `(storage.foldername(name))[1]::uuid` passes `is_business_member` |
| `invoice-pdfs` | No | `{business_id}/{invoice_id}/{updated_epoch}.pdf` | Members read; writes by service role only |

## 8. Data snapshots
When an invoice is **sent**, `client_snapshot` and `business_snapshot` are written:
```json
{
  "business": {
    "name": "Winston Studio",
    "legal_name": "PT Winston Kreatif Nusantara",
    "address": "Jl. Kemang Raya 12, Jakarta Selatan",
    "npwp": "01.234.567.8-901.000",
    "email": "winston@tagihin.id",
    "logo_path": "b1.../logo.png",
    "bank": { "bank_name": "BCA", "account_name": "Winston Juliand", "account_number": "1234567890" }
  },
  "client": {
    "name": "Budi Santoso",
    "company": "PT Acme Indonesia",
    "email": "budi@acme.co.id",
    "address": "…",
    "npwp": "…"
  }
}
```
The PDF and public page render from snapshots (falling back to live data for drafts) so later profile edits don't rewrite history.

## 9. Example: totals for one invoice
| Item | Qty | Unit price (IDR) | Amount |
|---|---|---|---|
| Brand identity design | 1 | 12.000.000 | 12.000.000 |
| Social media kit | 2 | 1.500.000 | 3.000.000 |
| **Subtotal** | | | **15.000.000** |
| Discount 10% | | | −1.500.000 |
| PPN 11% (on 13.500.000) | | | +1.485.000 |
| PPh 23 2% withholding | | | −270.000 |
| **Total** | | | **14.715.000** |

Stored values: `subtotal=15000000, discount_total=1500000, tax_total=1215000, total=14715000`.

## 10. Seed data (`supabase/seed.sql` & `lib/demo-store.ts`)
- Currencies (`IDR`, `USD`, `SGD`, `EUR`, `AUD`).
- Demo user `winston@tagihin.id` (**Winston Juliand**) with business **Winston Studio** (`PT Winston Kreatif Nusantara`), BCA bank account (`Winston Juliand`), tax rates `PPN 11%` (default) and `PPh 23 2%` (withholding), 6 clients, and invoices across all statuses over the last 6 months with matching payments so the dashboard chart is populated.

## 11. UU PDP Compliance & Monthly Tax Export Queries (v1.1)
- **Full JSON Data Export (`GET /api/account/export`):** Queries `profiles`, `businesses`, `bank_accounts`, `tax_rates`, `clients`, `invoices` (with `invoice_items` & `invoice_taxes`), `payments`, `invoice_events`, and `email_logs` scoped to the authenticated owner and returns a downloadable `tagihin-export-YYYY-MM-DD.json`.
- **Cascading Account Deletion (`POST /api/account/delete`):** Validates explicit `confirmation === "DELETE"`, deletes tenant files in `logos` and `invoice-pdfs` buckets, and removes the user via Supabase Admin Auth (`auth.admin.deleteUser`), cascading through `profiles → businesses → all child tables` (or resets Demo Mode state locally).
- **Monthly Tax-Ready CSV (`GET /api/invoices/export`):** Aggregates `invoice_taxes` by `is_withholding` so additive PPN (`is_withholding = false`) and withholding PPh (`is_withholding = true`) export into dedicated columns via `lib/csv.ts`.
