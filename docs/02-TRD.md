# Tagihin — Technical Requirements Document (TRD)

![System architecture](./02-TRD.png)

| Field | Value |
|---|---|
| Product | **Tagihin™ — Built by Winston Juliand** |
| Version | 1.1 |
| Date | 24 December 2026 |
| Deployment | Vercel (`tagihin-wjs.vercel.app`) + Supabase (`tagihin-prod`) + local Demo Mode fallback |
| Scope | Web app + marketing & legal site + public invoice pages + payment webhooks + tax CSV & UU PDP APIs |
| Related | [PRD](./01-PRD.md) · [App Flow](./03-App-Flow.md) · [Design Brief](./04-Design-Brief.md) · [Backend Schema](./05-Backend-Schema.md) · [Implementation Plan](./06-Implementation-Plan.md) |

---

## 1. Technology stack

| Layer | Choice | Version | Why |
|---|---|---|---|
| Framework | **Next.js** (App Router, Server Components, Server Actions, Route Handlers) | 15.x | Full-stack React, SSR for public pages, zero-config Vercel deploy |
| Language | **TypeScript** (`strict: true`) | 5.x | Type safety end-to-end |
| UI runtime | React | 19.x | Required by Next 15 |
| Styling | **Tailwind CSS v4** with `@theme` tokens + Editorial Dark Mode (`html.dark`) | 4.x | Token-driven Light & Dark themes matching Steep |
| Primitives | Radix UI (Dialog, Popover, DropdownMenu, Select, Tabs, Tooltip) | latest | Accessible headless components styled to Steep |
| Icons | lucide-react (1.5px stroke) | latest | Thin, quiet line icons + floating Sun/Moon `ThemeToggle.tsx` |
| Fonts | `next/font/google`: **Source Serif 4** (substitute for Signifier) and **Inter** variable (substitute for Söhne) | — | Free, upright display weight 400 + Inter 430/450/480 |
| Forms | react-hook-form + zod (`@hookform/resolvers`) | latest | Shared schemas client & server |
| Backend | **Supabase**: Postgres 15 (`tagihin-prod`), Auth, Storage, RLS, pg_cron | — | Managed Postgres + auth + storage |
| Demo Fallback | `lib/demo-store.ts` + `lib/data/repository.ts` | — | Automatic persistent local Demo Mode when cloud env vars are absent |
| DB access | `@supabase/ssr` + `@supabase/supabase-js` | 2.x | Typed queries, cookie-based auth in RSC |
| Migrations | Supabase CLI SQL migrations (`supabase/migrations/*.sql`) | — | Versioned schema |
| PDF | `@react-pdf/renderer` (server-side in Node runtime) | 4.x | React components → A4 PDF consistent with web view |
| Email | **Resend** + HTML/React templates (`lib/email/*`) | latest | Simple API, bilingual EN/ID delivery |
| WhatsApp | `lib/whatsapp.ts` (`wa.me` deep link builder) | — | Indonesian phone normalization + polite EN/ID invoice & overdue reminders |
| CSV Export | `lib/csv.ts` + `GET /api/invoices/export` | — | UTF-8 BOM, formula-injection safe, split PPN additive & PPh withholding columns |
| Rate Limiting | **Upstash Redis** REST fixed-window pipeline (`lib/rate-limit.ts`) | — | Zero-dependency REST `INCR` + `EXPIRE NX` on public pay & PDF endpoints; fails open cleanly |
| Payments (IDR) | **Xendit** Invoice API v2 (`POST /v2/invoices`) | — | QRIS, VA, e-wallets, cards in one hosted page |
| Payments (non-IDR) | **Stripe** Checkout Sessions | 18.x | International cards |
| i18n | `next-intl` (locales `en`, `id`) | 4.x | App Router support, ICU messages |
| Charts | Recharts (custom-styled: Sienna / Dark Peach stroke, no axes/grid) | 2.x | Light, composable |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` | latest | Line-item reorder |
| Dates | `date-fns` + `date-fns-tz` (default TZ `Asia/Jakarta`) | 4.x | Tree-shakable |
| Testing | Vitest (unit), Playwright (E2E) | 3.x | Fast unit + real browser E2E |
| Hosting | **Vercel** (`tagihin-wjs.vercel.app`) | — | Production + Preview per PR |
| Package manager | pnpm | 9.x | Fast, strict |

## 2. System architecture

```mermaid
flowchart LR
  subgraph Client
    B["Browser - owner app (Light/Dark)"]
    P["Browser - payer, public link"]
    WA["WhatsApp (wa.me)"]
  end
  subgraph Vercel["Vercel (tagihin-wjs.vercel.app) - Next.js 15"]
    RSC["Server Components and Server Actions"]
    API["Route Handlers /api/*"]
    PDF["PDF renderer - Node runtime"]
    DEMO["Repository / Demo Store fallback"]
    CRON["Vercel Cron"]
  end
  subgraph Supabase["Supabase (tagihin-prod)"]
    AUTH["Auth"]
    DB[("Postgres + RLS")]
    ST[("Storage: logos, invoice-pdfs")]
  end
  X["Xendit Invoice API"]
  S["Stripe Checkout"]
  R["Resend Email"]
  U["Upstash Redis REST"]

  B --> RSC
  B -. wa.me .-> WA
  P --> RSC
  RSC --> DEMO
  DEMO --> AUTH
  DEMO --> DB
  DEMO --> ST
  API --> PDF
  API --> U
  RSC --> X
  RSC --> S
  RSC --> R
  X -- webhook --> API
  S -- webhook --> API
  API --> DB
  CRON --> API
```

### 2.1 Request types
| Type | Runtime | Auth | Examples |
|---|---|---|---|
| Marketing & Legal | SSG / Dynamic RSC | none | `/`, `/pricing`, `/privacy`, `/terms` |
| App pages | RSC, dynamic | Supabase session cookie (or Demo Mode) | `/app/dashboard`, `/app/invoices/[id]`, `/app/settings` |
| Mutations | Server Actions | session + RLS | `createInvoice`, `recordPayment`, `sendInvoice` |
| Public invoice | RSC, dynamic, `noindex` | token in URL, service role scoped by token | `/i/[token]`, `/i/[token]/thanks` |
| Files & Exports | Route Handlers (Node) | session or token + Upstash rate limit | `/api/invoices/[id]/pdf`, `/api/public/[token]/pdf`, `/api/invoices/export` |
| Account Compliance | Route Handlers (Node) | session + confirmation | `/api/account/export` (JSON), `/api/account/delete` (cascading) |
| Online Payments | Route Handlers (Node) | token + Upstash rate limit / signature | `/api/public/[token]/pay`, `/api/public/[token]/demo-pay`, `/api/public/[token]/status` |
| Webhooks | Route Handlers (Node) | provider signature | `/api/webhooks/xendit`, `/api/webhooks/stripe` |
| Cron | Route Handler | `CRON_SECRET` bearer | `/api/cron/mark-overdue` (daily 00:05 WIB) |

## 3. Project structure

```
tagihin/
├─ app/
│  ├─ [locale]/
│  │  ├─ (marketing)/page.tsx            # landing
│  │  ├─ (marketing)/pricing/page.tsx
│  │  ├─ (marketing)/privacy/page.tsx    # UU PDP Privacy Policy (EN/ID)
│  │  ├─ (marketing)/terms/page.tsx      # Terms of Service & Xendit KYC (EN/ID)
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (auth)/auth/callback/route.ts
│  │  ├─ onboarding/page.tsx
│  │  └─ app/
│  │     ├─ layout.tsx                   # app shell (top bar + bottom tabs)
│  │     ├─ dashboard/page.tsx
│  │     ├─ invoices/page.tsx            # status tabs + month filter + Export CSV
│  │     ├─ invoices/new/page.tsx
│  │     ├─ invoices/[id]/page.tsx       # detail + WhatsApp share + timeline
│  │     ├─ invoices/[id]/edit/page.tsx
│  │     ├─ clients/page.tsx
│  │     ├─ clients/[id]/page.tsx
│  │     └─ settings/page.tsx            # 5 tabs (profile, invoices, payments, taxes, account)
│  ├─ i/[token]/page.tsx                 # public invoice (locale from invoice)
│  ├─ i/[token]/thanks/page.tsx
│  ├─ actions/{clients,invoices,payments,settings}.ts
│  └─ api/
│     ├─ invoices/[id]/pdf/route.ts
│     ├─ invoices/export/route.ts        # Monthly Tax-Ready CSV export
│     ├─ account/export/route.ts         # UU PDP full JSON data export
│     ├─ account/delete/route.ts         # UU PDP cascading account deletion
│     ├─ onboarding/route.ts
│     ├─ public/[token]/pdf/route.ts     # Upstash rate-limited
│     ├─ public/[token]/pay/route.ts     # Upstash rate-limited
│     ├─ public/[token]/demo-pay/route.ts
│     ├─ public/[token]/status/route.ts
│     ├─ webhooks/xendit/route.ts
│     ├─ webhooks/stripe/route.ts
│     └─ cron/mark-overdue/route.ts
├─ components/ui/          # Steep primitives + Logo.tsx + ThemeToggle.tsx (Editorial Dark Mode)
├─ components/invoice/     # Editor, InvoiceDocument, InvoiceDetailClient, InvoicesListClient, InvoiceDialogs
├─ components/marketing/   # HeroSection, LandingSections
├─ lib/
│  ├─ money.ts             # minor units, formatting, rounding
│  ├─ totals.ts            # calculateInvoiceTotals (pure, unit-tested)
│  ├─ whatsapp.ts          # Indonesian phone normalization + wa.me EN/ID invoice & overdue links
│  ├─ csv.ts               # UTF-8 BOM, formula-injection safe CSV with split PPN & PPh columns
│  ├─ rate-limit.ts        # Upstash Redis REST fixed-window limiter (fails open if unconfigured)
│  ├─ demo-store.ts        # Persistent local Demo Mode store (Winston Studio seed)
│  ├─ data/repository.ts   # Seamless Live Supabase ↔ Demo Mode data router
│  ├─ supabase/{server,client,admin}.ts
│  ├─ payments/{provider.ts,xendit.ts,stripe.ts}
│  ├─ pdf/InvoicePdf.tsx
│  ├─ email/{send.ts,templates.ts}
│  └─ validation/schemas.ts
├─ messages/{en,id}.json
├─ supabase/migrations/*.sql
├─ supabase/seed.sql
├─ tests/
└─ styles/globals.css      # @theme Steep tokens + html.dark Editorial Dark Mode
```

## 4. Domain logic

### 4.1 Money
- All amounts stored as **`bigint` minor units** (integer). Currency exponent: `IDR 0`, `USD 2`, `SGD 2`, `EUR 2`, `AUD 2`.
- Quantities stored as `numeric(12,3)`. Line amount = `round_half_up(quantity × unit_price)` in minor units.
- Never use JS floats for money; use integer math and `decimal.js-light` for quantity multiplication.
- Formatting: `Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: exp, maximumFractionDigits: exp })` → `Rp 1.250.000` (id-ID), `$1,250.00` (en-US).

### 4.2 Totals algorithm (`lib/totals.ts`)
```ts
subtotal       = Σ round(qty_i × unit_price_i)
discount_total = discount_type === 'percent'
                   ? round(subtotal × discount_value / 100)
                   : min(discount_value, subtotal)
taxable        = subtotal − discount_total
tax_i          = round(taxable × rate_i / 100)
tax_total      = Σ additive tax_i − Σ withholding tax_i
total          = taxable + tax_total
amount_due     = total − amount_paid
```
The same function runs on the client (live preview) and on the server (authoritative, before persisting). Server always recomputes; client values are ignored.

### 4.3 Status machine
```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> sent: send email / WhatsApp / mark sent
  sent --> viewed: payer opens public link
  sent --> partially_paid: partial payment
  viewed --> partially_paid: partial payment
  sent --> paid: full payment
  viewed --> paid: full payment
  partially_paid --> paid: remaining paid
  draft --> void
  sent --> void
  viewed --> void
  partially_paid --> void: only if payments removed
  paid --> partially_paid: payment deleted
  paid --> [*]
  void --> [*]
```
`overdue` is a **derived flag** (`is_overdue`), not a status: true when `due_date < today(Asia/Jakarta)` and status ∈ {sent, viewed, partially_paid}.

### 4.4 Invoice numbering
Postgres function `next_invoice_number(business_id)` locks the business row (`SELECT … FOR UPDATE`), increments `next_invoice_seq`, returns `{prefix}-{YYYY}-{seq padded to 4}`. Unique index on `(business_id, number)`.

### 4.5 v1.1 Utility modules
- **WhatsApp (`lib/whatsapp.ts`):** Normalizes Indonesian phone numbers (strips spaces/dashes/parens, converts leading `0` to `62`, strips leading `+`) and generates `https://wa.me/{phone}?text={encoded}` URLs with polite EN/ID copy for initial invoice delivery and overdue reminders.
- **Tax-Ready CSV (`lib/csv.ts` + `GET /api/invoices/export`):** Filters invoices by `month=YYYY-MM` (or all), prefixes UTF-8 BOM (`\uFEFF`) for clean Microsoft Excel import, neutralizes CSV formula injection (`=`, `+`, `-`, `@`, tab, CR), and outputs distinct columns for `Subtotal`, `Discount`, `PPN (Additive Tax)`, `PPh (Withholding Tax)`, `Total`, `Amount Paid`, and `Amount Due`.
- **Automatic Demo Mode Fallback (`lib/demo-store.ts` + `lib/data/repository.ts`):** Detects whether Supabase, Xendit, Resend, and Upstash credentials are present via `lib/env.ts`. When running locally or in unconfigured previews, seamlessly serves a persistent local Demo Mode pre-seeded with **Winston Studio** (`PT Winston Kreatif Nusantara`) so every screen, editor, PDF, CSV, WhatsApp link, and simulated payment works out of the box.

## 5. Payments integration

### 5.1 Provider abstraction
```ts
interface PaymentProvider {
  createPaymentLink(input: {
    invoiceId: string; externalId: string; amount: number; currency: string;
    payerEmail?: string; description: string; successUrl: string; failureUrl: string;
  }): Promise<{ externalId: string; url: string; expiresAt: Date }>;
  verifyWebhook(req: Request): Promise<NormalizedPaymentEvent | null>;
}
```
Provider selection: `currency === 'IDR' ? xendit : stripe` (with Demo Mode fallback to `/api/public/[token]/demo-pay`).

### 5.2 Xendit
- Create: `POST https://api.xendit.co/v2/invoices` with `external_id = tgh_{invoiceId}_{nonce}`, `amount`, `currency: 'IDR'`, `payer_email`, `description`, `success_redirect_url`, `failure_redirect_url`, `invoice_duration` (24h).
- Webhook: verify header `x-callback-token === XENDIT_WEBHOOK_TOKEN` (constant-time compare). Handle `status: PAID | SETTLED | EXPIRED`.
- Store link in `payment_links`; reuse while `status = pending` and amount equals current `amount_due`.

### 5.3 Stripe
- Create Checkout Session (`mode: 'payment'`, `line_items` single item "Invoice INV-…", `metadata.invoice_id`).
- Webhook: `stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET)`; handle `checkout.session.completed` and `checkout.session.expired`.

### 5.4 Webhook processing (both providers)
1. Verify signature → 401 if invalid.
2. Insert into `payment_events (provider, event_id)`; on unique violation return 200 (idempotent).
3. In a DB transaction (RPC `apply_online_payment`): insert `payments`, update `payment_links.status`, recompute `amount_paid`, set status, insert `invoice_events`.
4. Send "Invoice paid" email to owner and receipt to payer (async, failures logged, not retried in-request).
5. Return 200 within 5 s.

## 6. PDF generation
- `lib/pdf/InvoicePdf.tsx` built with `@react-pdf/renderer`, fonts registered from `/public/fonts` (Source Serif 4 Regular, Inter Regular/Medium TTF).
- Route `GET /api/invoices/[id]/pdf` (owner) and `GET /api/public/[token]/pdf` (payer, Upstash rate-limited). `runtime = 'nodejs'`.
- Cache: store at `invoice-pdfs/{business_id}/{invoice_id}/{updated_at_epoch}.pdf`; regenerate when `invoices.updated_at` changes.
- File name: `{number}-{client-slug}.pdf`.

## 7. Email & messaging
| Channel / Template | Trigger | Recipient |
|---|---|---|
| `invoice-sent` (Email) | Send dialog | Client (+CC) — includes link and optional PDF |
| `invoice-reminder` (Email) | "Send reminder" | Client |
| `invoice-paid-owner` (Email) | Webhook / manual full payment | Owner |
| `payment-receipt` (Email) | Online payment | Payer |
| Auth magic link | Supabase Auth (custom SMTP via Resend) | User |
| WhatsApp (`wa.me`) | Invoice Detail / Send dialog | Client phone (EN/ID invoice or overdue reminder) |

- From: `"{Business name} via Tagihin" <invoices@mail.tagihin.id>`, `reply_to` = business email.
- Every email send is logged in `email_logs` with Resend message id.

## 8. Security & UU PDP compliance

| Concern | Control |
|---|---|
| Data isolation | RLS on every table; policies via `is_business_member(business_id)` helper (owner-only in v1.1) |
| Service role | Only used server-side in `lib/supabase/admin.ts` for: public token lookups, webhooks, account deletion, cron. Never imported in client components (`import 'server-only'`). |
| Public tokens | 32 random bytes → base64url (43 chars); unique index; regenerate endpoint; public page `noindex, nofollow`; `Referrer-Policy: no-referrer` |
| Webhooks | Signature/token verification, raw body for Stripe, idempotency table, amount & currency cross-check against invoice |
| Input validation | zod on every Server Action and Route Handler |
| CSRF | Server Actions (built-in origin check); Route Handlers mutate only with session or signatures |
| Rate limiting | `lib/rate-limit.ts` Upstash Redis REST fixed-window pipeline (`INCR` + `EXPIRE NX`) active on `/api/public/[token]/pay` and `/api/public/[token]/pdf`; fails open cleanly if unconfigured |
| CSV safety | `lib/csv.ts` sanitizes leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) to prevent Excel formula injection |
| Uploads | MIME + size validation; ≤ 2 MB logo cap |
| Headers | CSP, HSTS, `X-Content-Type-Options`, `frame-ancestors 'none'` |
| UU PDP (UU 27/2022) | Bilingual `/privacy` & `/terms`; `GET /api/account/export` (full JSON portability); `POST /api/account/delete` (cascading account deletion gated by `DELETE` confirmation modal) |

## 9. Environment variables
```
NEXT_PUBLIC_SITE_URL=https://tagihin-wjs.vercel.app
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
EMAIL_FROM=invoices@mail.tagihin.id
XENDIT_SECRET_KEY=
XENDIT_WEBHOOK_TOKEN=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
CRON_SECRET=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
SENTRY_DSN=
```
*Note: When Supabase/provider env vars are omitted locally, Tagihin automatically activates persistent local Demo Mode (`lib/demo-store.ts`).*

## 10. Performance & quality budgets
| Metric | Budget |
|---|---|
| LCP (landing, public invoice) | < 2.5 s p75 |
| INP | < 200 ms |
| CLS | < 0.05 (fonts via `next/font` with `adjustFontFallback`) |
| JS per route (gzip) | < 180 KB app, < 90 KB public invoice |
| PDF generation | < 1.5 s p95 |
| Webhook handling | < 2 s p95 |
| Unit test coverage | ≥ 90% for `lib/money.ts`, `lib/totals.ts`, `lib/csv.ts`, `lib/whatsapp.ts` |

## 11. Testing strategy
- **Unit (Vitest):** money rounding (IDR/USD), totals with discount + additive + withholding taxes, CSV formula-injection sanitization & split PPN/PPh columns, WhatsApp Indonesian phone normalization & EN/ID templates, rate-limiter fail-open/limit logic, zod schemas.
- **Integration:** Server Actions & Route Handlers against Supabase / Demo Mode, RLS isolation tests, webhook idempotency tests.
- **E2E (Playwright):** release-criteria flow in EN and ID, Light and Editorial Dark Mode, mobile (360px) and desktop (1280px).
- **Accessibility:** `@axe-core/playwright` on every page in Light & Dark Mode, zero serious violations.

## 12. Environments & CI/CD
| Env | Supabase | Payments | URL |
|---|---|---|---|
| Local / Demo | `lib/demo-store.ts` or `supabase start` | Demo pay or test keys | `localhost:3000` |
| Preview | Preview branch / Demo fallback | test keys | `*.vercel.app` |
| Production | Supabase `tagihin-prod` (PITR backups) | Xendit + Stripe | `https://tagihin-wjs.vercel.app` |

CI on PR: `pnpm lint` → `pnpm typecheck` → `pnpm test` → `pnpm build`. Migrations applied to `tagihin-prod` via `supabase db push`.
