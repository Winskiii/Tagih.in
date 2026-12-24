# Tagihin — Web Development Master Prompt

> Copy and paste this prompt into your AI coding agent (or open this workspace and instruct the agent to execute `WEB_DEV_PROMPT.md` phase by phase).

---

## Role & Mission

You are a senior full-stack product engineer and design-systems specialist. Build **Tagihin** (*"Invoices, written like letters."*), an editorial invoicing web application for Indonesian freelancers and small businesses, using the **Steep** visual design system.

Before writing any code, read all reference documents in this repository and treat them as your source of truth:

1. **Design system:** `STEEP DESIGN.md`
2. **Product Requirements (PRD):** `docs/01-PRD.md`
3. **Technical Requirements (TRD):** `docs/02-TRD.md`
4. **App Flow:** `docs/03-App-Flow.md`
5. **Design Brief:** `docs/04-Design-Brief.md`
6. **Backend Schema:** `docs/05-Backend-Schema.md`
7. **Implementation Plan:** `docs/06-Implementation-Plan.md`

---

## Tech Stack (Locked)

- **Framework:** Next.js 15 (App Router, Server Components, Server Actions, Route Handlers), React 19, TypeScript (`strict: true`), pnpm
- **Styling:** Tailwind CSS v4 (`@theme` tokens copied verbatim from `STEEP DESIGN.md`), Radix UI headless primitives, `lucide-react` (1.5px stroke)
- **Fonts:** `next/font/google` — **Source Serif 4** (400 regular & 400 italic → `--font-signifier`) and **Inter** variable (400, 430, 450, 480, 500 → `--font-sohne`)
- **Backend:** Supabase (Postgres 15, Auth with email magic link + Google OAuth, Storage private buckets `logos` & `invoice-pdfs`, Row Level Security, `pg_cron`), `@supabase/ssr`, `@supabase/supabase-js`
- **Forms & Validation:** `react-hook-form`, `zod`, `@hookform/resolvers`, `@t3-oss/env-nextjs`
- **Documents & Delivery:** `@react-pdf/renderer` (Node runtime, cached in Storage), **Resend** + React Email
- **Payments:** **Xendit** Invoice API v2 (IDR: QRIS, VA, e-wallets, cards) + **Stripe** Checkout (USD, SGD, EUR, AUD) behind a shared `PaymentProvider` interface
- **i18n & Charts:** `next-intl` (`en` default + `id` Bahasa Indonesia), Recharts (custom Sienna stroke, no gridlines), `@dnd-kit/core` + `@dnd-kit/sortable`, `date-fns` + `date-fns-tz` (`Asia/Jakarta`), `decimal.js-light`
- **Testing:** Vitest + Testing Library (unit), Playwright + `@axe-core/playwright` (E2E & a11y)

---

## Non-Negotiable Visual Rules (Steep Discipline)

Follow `STEEP DESIGN.md` and `docs/04-Design-Brief.md` strictly:

1. **97% Achromatic Palette:** Use only the Steep tokens (`#17191c` Ink Black, `#ffffff` Paper White, `#f2f2f3` Mist Gray, `#fafafb` Fog White, `#777b86` Slate Gray / `#6b6f7a` for <15px AA, `#979799` Ash Gray, `#a3a6af` Smoke Gray, `#ececec` hairline) plus the sole chromatic accent pair: **Blush Peach (`#fbe1d1`)** and **Sienna Brown (`#5d2a1a`)**.
2. **No semantic rainbow colors:** Never add green, red, blue, or purple for status badges, alerts, or buttons. Express all 7 invoice statuses (`draft`, `sent`, `viewed`, `partially_paid`, `paid`, `overdue`, `void`) using monochrome contrast, borders, glyphs, and Peach/Sienna for `overdue` only.
3. **One Peach per screen:** Use Blush Peach at most once per page/screen (e.g., landing testimonial, dashboard empty-state or Overdue badge, invoice document Amount Due callout). Never put Peach on a dark or colored surface.
4. **Serif stays weight 400:** Source Serif 4 is used for Display (90px, `-2.25px`), Heading-lg (64px, `-0.96px`), and Heading (44px, `-0.66px`) strictly at weight `400`, with italic phrases for editorial emphasis. Never bold the serif.
5. **Half-step sans weights:** Use Inter weights `400`, `430`, `450`, `480`, `500` and `font-variant-numeric: tabular-nums` on all currency figures and tables.
6. **Structural radii:** `9999px` on all buttons and badges; `24px` on Neutral & Peach cards and dialogs; `20px` on Floating Product Artifacts and the invoice document preview; `16px` on inputs; `12px` on logos/images. Never below `12px`.
7. **Shadow restraint:** Zero drop shadow on Neutral Mist cards or Accent Peach cards. Apply `--shadow-subtle-3` exclusively to Floating Product Artifacts and the A4 invoice preview, `--shadow-subtle-2` to dialogs, and `--shadow-subtle` to popovers/toasts.
8. **Matched pill pairs:** Pair primary filled pills (`#17191c` bg, white text) with secondary ghost pills (transparent, `1px solid #17191c`) on the same row. Inline links use `→` in the label and underline only on hover.
9. **Top-bar app shell (no sidebar):** Keep the app airy and magazine-like with a transparent top bar (logo, Dashboard / Invoices / Clients / Settings, "New invoice" pill, avatar menu) on desktop and a clean bottom tab bar on mobile.

---

## Core Engineering Requirements

### 1. Database & Security (`docs/05-Backend-Schema.md`)
- Implement all SQL migrations under `supabase/migrations/` for all 14 tables (`currencies`, `profiles`, `businesses`, `bank_accounts`, `tax_rates`, `clients`, `invoices`, `invoice_items`, `invoice_taxes`, `payment_links`, `payments`, `payment_events`, `invoice_events`, `email_logs`), enums, indexes, triggers, and RPCs (`is_business_member`, `next_invoice_number`, `recalc_invoice_payment_state`, `apply_online_payment`, `mark_overdue_invoices`, `get_dashboard_summary`, `get_monthly_revenue`).
- Enable **Row Level Security** on every table. `payment_events` has no user policies (service role only).
- Never import `lib/supabase/admin.ts` in client code (enforce with `import 'server-only'`). Use the service role strictly for `/i/[token]`, payment webhooks, and cron.
- Include `supabase/seed.sql` with currencies and demo data (`Studio Raka`, 6 clients, 24 invoices across 6 months).

### 2. Money & Totals Engine (`lib/money.ts`, `lib/totals.ts`)
- Store every monetary amount as integer `bigint` minor units (`IDR` exponent `0`; `USD`, `SGD`, `EUR`, `AUD` exponent `2`). Never use floating-point math for money.
- Implement `calculateInvoiceTotals()` using `decimal.js-light` with half-up rounding:
  - `subtotal = Σ round_half_up(qty × unit_price)`
  - `discount_total` (% × 1000 or fixed minor units, capped at subtotal)
  - `taxable = subtotal - discount_total`
  - Additive taxes (e.g., PPN 11%) add to `tax_total`; withholding taxes (e.g., PPh 23 2%) subtract from `tax_total`
  - `total = taxable + tax_total`; `amount_due = total - amount_paid`
- Always recompute totals server-side inside Server Actions before saving; never trust client-submitted totals.
- Write unit tests verifying the exact example in `docs/05-Backend-Schema.md` §9 (`15,000,000` subtotal, `10%` discount, `+11%` PPN, `-2%` PPh 23 → `total = 14,715,000`).

### 3. Features to Build (All P0 + P1 in `docs/01-PRD.md`)
- **Marketing Landing (`/`):** Transparent nav, centered Display serif hero (*"Get paid like you mean it."*), matched pill pair, 4 floating product artifacts (invoice table, "Paid" stat card with Sienna sparkline, revenue chart, quick-create composer), 3-column Neutral feature cards, 2-column local payments showcase, single Blush Peach testimonial card, pricing teaser, footer.
- **Auth & 3-Step Onboarding (`/login`, `/onboarding`):** Magic link + Google OAuth, business profile + logo upload (≤ 2 MB to `logos`), invoice defaults (IDR, 14 days, `INV`, EN/ID), bank account & online payments toggle.
- **Dashboard (`/app/dashboard`):** Serif greeting, 4 floating KPI cards (Outstanding, Overdue, Paid this month, Avg. days to pay), 6-month Sienna revenue line chart (no gridlines), Recent invoices, Top clients, and a Peach empty-state card for new users.
- **Clients (`/app/clients`, `/app/clients/[id]`):** Search, sort by outstanding, create/edit dialog, soft archive, client detail with billed/paid/outstanding totals and invoices list.
- **Invoice Editor & Detail (`/app/invoices/*`):** 2-column desktop editor (form in Neutral cards left, sticky A4 `InvoiceDocument` live preview right), inline client creation, `@dnd-kit` line-item reordering, discount + multiple taxes, 3s debounced draft autosave, sequential race-safe numbering, duplicate invoice, void with reason, activity timeline.
- **PDF, Email & Public Invoice (`/i/[token]`, `/api/*`):** Server-rendered A4 PDF via `@react-pdf/renderer` matching the web view and cached in `invoice-pdfs` by `updated_at`; Resend email sending (invoice + PDF attachment, manual reminder, paid owner alert, payer receipt); public page with `noindex`, 256-bit base64url token, automatic `viewed` tracking (skipping owner), Paid/Void states, bank details, and regenerate-link control.
- **Payments (`/api/public/[token]/pay`, `/api/webhooks/{xendit,stripe}`):** IDR → Xendit Invoice API v2; USD/SGD/EUR/AUD → Stripe Checkout. Reuse unexpired pending links when `amount_due` matches. Verify webhook signatures/tokens, deduplicate via `payment_events`, settle atomically with `apply_online_payment`, poll status on `/i/[token]/thanks`. Support manual & partial payments.
- **Settings (`/app/settings/*`):** Profile, Invoices, Payments (bank accounts + online toggle), Taxes (PPN/PPh CRUD), Account (EN/ID language, sign out, delete account).
- **i18n (`messages/en.json`, `messages/id.json`):** Zero hard-coded UI strings; full English and Bahasa Indonesia copy with locale-aware `Intl.NumberFormat` and `Asia/Jakarta` dates.

---

## Execution Protocol

Work strictly in the phased order defined in `docs/06-Implementation-Plan.md`:

1. **Phase 0 — Foundation & setup:** Scaffold Next.js 15, Tailwind v4, Supabase SSR, `next-intl`, env validation, linting, and Vitest/Playwright config.
2. **Phase 1 — Design system & landing page:** Implement Steep `@theme` tokens, fonts, `components/ui/*` primitives, `/dev/ui` showcase, and the editorial landing page.
3. **Phase 2 — Auth, onboarding & settings:** Apply `0001_init.sql`, build login, middleware guards, 3-step onboarding, app shell, settings tabs, and RLS tests.
4. **Phase 3 — Clients & invoice engine:** Apply `0002_invoices.sql`, build `lib/money.ts` & `lib/totals.ts` (with tests), clients CRUD, invoice editor with live preview, list, and detail.
5. **Phase 4 — Documents & delivery:** Build `InvoicePdf.tsx`, PDF caching routes, React Email templates, send/reminder dialogs, and `/i/[token]` public page with rate limiting.
6. **Phase 5 — Payments:** Apply `0003_payments.sql`, implement Xendit & Stripe providers, Pay Now route, verified idempotent webhooks, `/i/[token]/thanks` polling, and manual/partial payments.
7. **Phase 6 — Dashboard, i18n, QA & polish:** Wire dashboard RPCs & Recharts Sienna line chart, `pg_cron` overdue job, complete EN/ID translations, run Playwright E2E + `@axe-core/playwright` + visual checks at 360px and 1280px.

### After Every Phase
- Run `pnpm typecheck`, `pnpm lint`, and `pnpm test`.
- Fix all errors before moving to the next phase.
- Report a brief checklist of what was built, verified, and any env vars or external keys needed from the user.
