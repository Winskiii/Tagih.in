# Tagihin — Technical Requirements Document (TRD)

![System architecture](./02-TRD.png)

| Field | Value |
|---|---|
| Version | 1.0 (MVP) |
| Date | 24 December 2026 |
| Scope | Web app + marketing site + public invoice pages + payment webhooks |
| Related | [PRD](./01-PRD.md) · [App Flow](./03-App-Flow.md) · [Design Brief](./04-Design-Brief.md) · [Backend Schema](./05-Backend-Schema.md) · [Implementation Plan](./06-Implementation-Plan.md) |

---

## 1. Technology stack

| Layer | Choice | Version | Why |
|---|---|---|---|
| Framework | **Next.js** (App Router, Server Components, Server Actions, Route Handlers) | 15.x | Full-stack React, SSR for public pages, great Vercel support |
| Language | **TypeScript** (`strict: true`) | 5.x | Type safety end-to-end |
| UI runtime | React | 19.x | Required by Next 15 |
| Styling | **Tailwind CSS v4** with `@theme` tokens from STEEP DESIGN.md | 4.x | Token-driven, matches design file's Tailwind v4 block |
| Primitives | Radix UI (Dialog, Popover, DropdownMenu, Select, Tabs, Toast, Tooltip) | latest | Accessible headless components styled to Steep |
| Icons | lucide-react (1.5px stroke) | latest | Thin, quiet line icons |
| Fonts | `next/font/google`: **Source Serif 4** (substitute for Signifier) and **Inter** variable (substitute for Söhne) | — | Free, variable weights 430/450/480 supported |
| Forms | react-hook-form + zod (`@hookform/resolvers`) | latest | Shared schemas client & server |
| Backend | **Supabase**: Postgres 15, Auth, Storage, RLS, pg_cron | — | Managed Postgres + auth + storage |
| DB access | `@supabase/ssr` + `@supabase/supabase-js` with generated types (`supabase gen types`) | 2.x | Typed queries, cookie-based auth in RSC |
| Migrations | Supabase CLI SQL migrations (`supabase/migrations/*.sql`) | — | Versioned schema |
| PDF | `@react-pdf/renderer` (server-side in Node runtime) | 4.x | React components → PDF, consistent with web view |
| Email | **Resend** + React Email | latest | Simple API, React templates |
| Payments (IDR) | **Xendit** Invoice API v2 (`POST /v2/invoices`) | — | QRIS, VA, e-wallets, cards in one hosted page |
| Payments (non-IDR) | **Stripe** Checkout Sessions | latest | International cards |
| i18n | `next-intl` (locales `en`, `id`) | 3.x | App Router support, ICU messages |
| Charts | Recharts (custom-styled: Sienna stroke, no axes/grid) | 2.x | Light, composable |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` | latest | Line-item reorder |
| Dates | `date-fns` + `date-fns-tz` (default TZ `Asia/Jakarta`) | 3.x | Tree-shakable |
| Validation of env | `@t3-oss/env-nextjs` | latest | Fail fast on missing secrets |
| Testing | Vitest + Testing Library (unit), Playwright (E2E) | latest | Fast unit + real browser E2E |
| Lint/format | ESLint (next config), Prettier, `prettier-plugin-tailwindcss` | — | Consistency |
| Hosting | **Vercel** (Production + Preview per PR) | — | Zero-config Next.js |
| Monitoring | Sentry (errors), Vercel Analytics (Web Vitals) | — | Observability |
| Package manager | pnpm | 9.x | Fast, strict |

## 2. System architecture

```mermaid
flowchart LR
  subgraph Client
    B["Browser - owner app"]
    P["Browser - payer, public link"]
  end
  subgraph Vercel["Vercel - Next.js 15"]
    RSC["Server Components and Server Actions"]
    API["Route Handlers /api/*"]
    PDF["PDF renderer - Node runtime"]
    CRON["Vercel Cron"]
  end
  subgraph Supabase
    AUTH["Auth"]
    DB[("Postgres + RLS")]
    ST[("Storage: logos, invoice-pdfs")]
  end
  X["Xendit Invoice API"]
  S["Stripe Checkout"]
  R["Resend Email"]

  B --> RSC
  P --> RSC
  RSC --> AUTH
  RSC --> DB
  RSC --> ST
  API --> PDF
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
| Marketing pages | Static (SSG) | none | `/`, `/pricing` |
| App pages | RSC, dynamic | Supabase session cookie | `/app/dashboard`, `/app/invoices/[id]` |
| Mutations | Server Actions | session + RLS | `createInvoice`, `recordPayment` |
| Public invoice | RSC, dynamic, `noindex` | token in URL, server uses service role scoped by token | `/i/[token]` |
| Files | Route Handlers (Node) | session or token | `/api/invoices/[id]/pdf`, `/api/public/[token]/pdf` |
| Webhooks | Route Handlers (Node) | provider signature | `/api/webhooks/xendit`, `/api/webhooks/stripe` |
| Cron | Route Handler | `CRON_SECRET` bearer | `/api/cron/mark-overdue` (daily 00:05 WIB) |

## 3. Project structure

```
tagihin/
├─ app/
│  ├─ [locale]/
│  │  ├─ (marketing)/page.tsx            # landing
│  │  ├─ (marketing)/pricing/page.tsx
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (auth)/auth/callback/route.ts
│  │  ├─ onboarding/page.tsx
│  │  └─ app/
│  │     ├─ layout.tsx                   # app shell (top bar)
│  │     ├─ dashboard/page.tsx
│  │     ├─ invoices/page.tsx
│  │     ├─ invoices/new/page.tsx
│  │     ├─ invoices/[id]/page.tsx       # detail
│  │     ├─ invoices/[id]/edit/page.tsx
│  │     ├─ clients/page.tsx
│  │     ├─ clients/[id]/page.tsx
│  │     └─ settings/{profile,invoices,payments,taxes,account}/page.tsx
│  ├─ i/[token]/page.tsx                 # public invoice (locale from invoice)
│  ├─ i/[token]/thanks/page.tsx
│  └─ api/
│     ├─ invoices/[id]/pdf/route.ts
│     ├─ public/[token]/pdf/route.ts
│     ├─ public/[token]/pay/route.ts
│     ├─ webhooks/xendit/route.ts
│     ├─ webhooks/stripe/route.ts
│     └─ cron/mark-overdue/route.ts
├─ components/ui/          # Steep primitives: Button, Card, Input, Badge, Dialog…
├─ components/invoice/     # Editor, LineItems, TotalsPanel, InvoiceDocument (web), StatusBadge
├─ components/marketing/   # Hero, FloatingArtifact, FeatureCard, PeachQuote
├─ lib/
│  ├─ money.ts             # minor units, formatting, rounding
│  ├─ totals.ts            # calculateInvoiceTotals (pure, unit-tested)
│  ├─ supabase/{server,client,admin}.ts
│  ├─ payments/{provider.ts,xendit.ts,stripe.ts}
│  ├─ pdf/InvoicePdf.tsx
│  ├─ email/{send.ts,templates/*.tsx}
│  └─ validation/*.ts      # zod schemas
├─ messages/{en,id}.json
├─ supabase/migrations/*.sql
├─ supabase/seed.sql
├─ tests/{unit,e2e}/
└─ styles/globals.css      # @theme tokens
```

## 4. Domain logic

### 4.1 Money
- All amounts stored as **`bigint` minor units** (integer). Currency exponent: `IDR 0`, `USD 2`, `SGD 2`, `EUR 2`, `AUD 2`.
- Quantities stored as `numeric(12,3)`. Line amount = `round_half_up(quantity × unit_price)` in minor units.
- Never use JS floats for money; use integer math (`bigint` or integer `number` within safe range) and a decimal library (`decimal.js-light`) for quantity multiplication.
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
  draft --> sent: send email / mark as sent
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
Provider selection: `currency === 'IDR' ? xendit : stripe`.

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
- `lib/pdf/InvoicePdf.tsx` built with `@react-pdf/renderer`, fonts registered from `/public/fonts` (Source Serif 4 Regular/Italic, Inter Regular/Medium TTF).
- Route `GET /api/invoices/[id]/pdf` (owner) and `GET /api/public/[token]/pdf` (payer). `runtime = 'nodejs'`.
- Cache: store at `invoice-pdfs/{business_id}/{invoice_id}/{updated_at_epoch}.pdf`; regenerate when `invoices.updated_at` changes.
- File name: `{number}-{client-slug}.pdf`.

## 7. Email
| Template | Trigger | Recipient |
|---|---|---|
| `invoice-sent` | Send dialog | Client (+CC) — includes link and optional PDF |
| `invoice-reminder` | "Send reminder" | Client |
| `invoice-paid-owner` | Webhook / manual full payment | Owner |
| `payment-receipt` | Online payment | Payer |
| Auth magic link | Supabase Auth (custom SMTP via Resend) | User |

- From: `"{Business name} via Tagihin" <invoices@mail.tagihin.id>`, `reply_to` = business email.
- Every send logged in `email_logs` with Resend message id.

## 8. Security

| Concern | Control |
|---|---|
| Data isolation | RLS on every table; policies via `is_business_member(business_id)` helper (owner-only in MVP) |
| Service role | Only used server-side in `lib/supabase/admin.ts` for: public token lookups, webhooks, cron. Never imported in client components (enforced with `server-only`). |
| Public tokens | 32 random bytes → base64url (43 chars); unique index; regenerate endpoint; public page `noindex, nofollow`; `Referrer-Policy: no-referrer` |
| Webhooks | Signature/token verification, raw body for Stripe, idempotency table, amount & currency cross-check against invoice |
| Input validation | zod on every Server Action and Route Handler |
| CSRF | Server Actions (built-in origin check); Route Handlers mutate only with session or signatures |
| Rate limiting | Upstash Ratelimit on `/api/public/*` (60 req/min/IP) and send-email actions (20/hour/user) |
| Uploads | MIME + size validation; SVG sanitized (DOMPurify) or rasterized |
| Headers | CSP (self + Supabase + Stripe/Xendit redirects), HSTS, `X-Content-Type-Options`, `frame-ancestors 'none'` |
| Secrets | Vercel env vars; validated by `@t3-oss/env-nextjs` |
| PII | PDP Law: account deletion cascades; data export (JSON/CSV) from settings (P1) |

## 9. Environment variables
```
NEXT_PUBLIC_SITE_URL=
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

## 10. Performance & quality budgets
| Metric | Budget |
|---|---|
| LCP (landing, public invoice) | < 2.5 s p75 |
| INP | < 200 ms |
| CLS | < 0.05 (fonts via `next/font` with `adjustFontFallback`) |
| JS per route (gzip) | < 180 KB app, < 90 KB public invoice |
| PDF generation | < 1.5 s p95 |
| Webhook handling | < 2 s p95 |
| Unit test coverage | ≥ 90% for `lib/money.ts`, `lib/totals.ts`, payments |

## 11. Testing strategy
- **Unit (Vitest):** money rounding (IDR/USD), totals with discount + additive + withholding taxes, status transitions, number formatting per locale, zod schemas.
- **Integration:** Server Actions against local Supabase (`supabase start`), RLS tests (user A cannot read user B data), webhook handlers with fixture payloads (duplicate delivery → single payment).
- **E2E (Playwright):** the release-criteria flow from the PRD in EN and ID; mobile viewport for editor and public page.
- **Visual:** Playwright screenshots of key screens compared against baselines.
- **Accessibility:** `@axe-core/playwright` on every page, zero serious violations.

## 12. Environments & CI/CD
| Env | Supabase | Payments | URL |
|---|---|---|---|
| Local | `supabase start` (Docker) | Xendit/Stripe test keys; Stripe CLI for webhooks; ngrok for Xendit | `localhost:3000` |
| Preview | Supabase branch / staging project | test keys | `*.vercel.app` |
| Production | Production project, PITR backups | live keys | `tagihin.id` |

GitHub Actions on PR: `pnpm lint` → `pnpm typecheck` → `pnpm test` → `supabase db lint` → Playwright against preview. Migrations applied to production via `supabase db push` in a manual-approval job.

## 13. Logging & observability
- Sentry for server/client errors with `invoice_id`/`business_id` tags (no PII in breadcrumbs).
- Structured logs (`pino`) for webhooks and cron with correlation id.
- Alerts: webhook 5xx rate > 1% / 10 min; cron failure; email bounce rate > 5%.
