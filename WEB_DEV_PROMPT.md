# Tagihin — Web Development Master Prompt

> **Tagihin™ — Built by Winston Juliand** · Version `1.1` · Updated `24 December 2026` · Production: `tagihin-wjs.vercel.app` (Vercel) + Supabase `tagihin-prod`

---

## Role & Mission

You are a senior full-stack product engineer and design-systems specialist maintaining and extending **Tagihin** (*"Invoices, written like letters."*), an editorial invoicing web application for Indonesian freelancers and small businesses built by **Winston Juliand** using the **Steep** visual design system (Light Paper + Editorial Dark Mode).

Before writing any code, read all reference documents in this repository and treat them as your source of truth:

1. **Design system:** `STEEP DESIGN.md`
2. **Product Requirements (PRD):** `docs/01-PRD.md`
3. **Technical Requirements (TRD):** `docs/02-TRD.md`
4. **App Flow:** `docs/03-App-Flow.md`
5. **Design Brief:** `docs/04-Design-Brief.md`
6. **Backend Schema:** `docs/05-Backend-Schema.md`
7. **Implementation Plan:** `docs/06-Implementation-Plan.md`

---

## Tech Stack (Locked — v1.1)

- **Framework:** Next.js 15 (App Router, Server Components, Server Actions, Route Handlers), React 19, TypeScript (`strict: true`), pnpm
- **Styling:** Tailwind CSS v4 (`@theme` tokens + Editorial Dark Mode via `html.dark` and `ThemeToggle.tsx`), Radix UI headless primitives, `lucide-react` (1.5px stroke)
- **Fonts:** `next/font/google` — **Source Serif 4** (upright weight `400` → `--font-signifier`) and **Inter** variable (`400`, `430`, `450`, `480`, `500` → `--font-sohne`)
- **Backend:** Supabase (`tagihin-prod`: Postgres 15, Auth with email magic link + Google OAuth, Storage private buckets `logos` & `invoice-pdfs`, Row Level Security, `pg_cron`), `@supabase/ssr`, `@supabase/supabase-js`, plus **Automatic Demo Mode Fallback** (`lib/demo-store.ts` + `lib/data/repository.ts`)
- **Forms & Validation:** `react-hook-form`, `zod`, `@hookform/resolvers`
- **Documents, Messaging & Exports:** `@react-pdf/renderer` (Node runtime), **Resend** (`lib/email/*`), **WhatsApp (`wa.me`)** (`lib/whatsapp.ts`), **Tax-Ready CSV** (`lib/csv.ts`)
- **Payments & Security:** **Xendit** Invoice API v2 (IDR: QRIS, VA, e-wallets, cards) + **Stripe** Checkout (USD, SGD, EUR, AUD) behind `PaymentProvider`; **Upstash Redis** REST fixed-window rate limiter (`lib/rate-limit.ts`) on `/api/public/[token]/pay` and `/api/public/[token]/pdf`
- **i18n & Charts:** `next-intl` v4 (`en` default + `id` Bahasa Indonesia), Recharts (Sienna / Dark Peach stroke, no gridlines), `@dnd-kit/core` + `@dnd-kit/sortable`, `date-fns` + `date-fns-tz` (`Asia/Jakarta`), `decimal.js-light`
- **Testing & Hosting:** Vitest (unit), Playwright + `@axe-core/playwright` (E2E & a11y), Vercel (`tagihin-wjs.vercel.app`)

---

## Non-Negotiable Visual Rules (Steep Discipline + Editorial Dark Mode)

Follow `STEEP DESIGN.md` and `docs/04-Design-Brief.md` strictly:

1. **97% Achromatic Palette (Light & Dark):**
   - **Light Paper:** `#17191c` Ink Black, `#ffffff` Paper White, `#f2f2f3` Mist Gray, `#fafafb` Fog White, `#777b86` Slate Gray (`#6b6f7a` for <15px AA), `#979799` Ash Gray, `#a3a6af` Smoke Gray, `#ececec` hairline + **Blush Peach (`#fbe1d1`)** / **Sienna Brown (`#5d2a1a`)**.
   - **Editorial Dark Mode (`html.dark`):** `#111214` canvas, `#181a1f` elevated artifact, `#15171b` fog surface, `#1d1f24` neutral mist, `#f4f4f6` ink, `#a1a5b0` slate, `#848894` ash, `#6f737f` smoke, `#2a2d35` hairline + **`#38231a` / `#f6cdb4`** warm peach accent (chart stroke `#f0b896`), controlled by the floating circular bottom-right Sun/Moon toggle in `components/ui/ThemeToggle.tsx`.
2. **No semantic rainbow colors:** Never add green, red, blue, or purple for status badges, alerts, or buttons. Express all 7 invoice statuses (`draft`, `sent`, `viewed`, `partially_paid`, `paid`, `overdue`, `void`) using monochrome contrast, borders, glyphs, and Peach/Sienna for `overdue` only.
3. **One Peach per screen:** Use Blush Peach (or Dark Peach `#38231a` / `#f6cdb4`) at most once per screen. Never put bright `#fbe1d1` on a dark surface.
4. **Upright Serif weight 400 (zero italic gimmicks):** The `Tagihin` wordmark (`Logo.tsx`) and Display/Heading headlines (`Get paid like you mean it.`) are strictly **upright** Source Serif 4 weight `400` — never italicize the final `"n"` in `Tagihin`, never use forced single-word italic display gimmicks, and never bold the serif.
5. **Half-step sans weights:** Use Inter weights `400`, `430`, `450`, `480`, `500` and `font-variant-numeric: tabular-nums` on all currency figures and tables.
6. **Structural radii:** `9999px` on all buttons and badges; `24px` on Neutral & Peach cards and dialogs; `20px` on Floating Product Artifacts and the invoice document preview; `16px` on inputs; `12px` on logos/images. Never below `12px`.
7. **Shadow restraint:** Zero drop shadow on Neutral Mist cards or Accent Peach cards. Apply `--shadow-subtle-3` exclusively to Floating Product Artifacts and the A4 invoice preview, `--shadow-subtle-2` to dialogs, and `--shadow-subtle` to popovers/toasts.
8. **Matched pill pairs & top-bar app shell:** Pair primary filled pills with secondary ghost pills on the same row. Keep the app airy with a transparent top bar (no sidebar) on desktop and a clean bottom tab bar on mobile.

---

## Core Engineering Requirements

### 1. Database, Security & Demo Mode (`docs/05-Backend-Schema.md`)
- Maintain all SQL migrations under `supabase/migrations/` for all 14 tables (`currencies`, `profiles`, `businesses`, `bank_accounts`, `tax_rates`, `clients`, `invoices`, `invoice_items`, `invoice_taxes`, `payment_links`, `payments`, `payment_events`, `invoice_events`, `email_logs`), enums, indexes, triggers, and RPCs (`is_business_member`, `next_invoice_number`, `recalc_invoice_payment_state`, `apply_online_payment`, `mark_overdue_invoices`, `get_dashboard_summary`, `get_monthly_revenue`).
- Enable **Row Level Security** on every table. `payment_events` has no user policies (service role only).
- Never import `lib/supabase/admin.ts` in client code (enforce with `import 'server-only'`).
- Preserve automatic fallback between live Supabase/Xendit/Resend/Upstash and persistent local Demo Mode (`lib/demo-store.ts` + `lib/data/repository.ts`), seeded with **Winston Studio** (`Winston Juliand`, `winston@tagihin.id`, `PT Winston Kreatif Nusantara`).

### 2. Money & Totals Engine (`lib/money.ts`, `lib/totals.ts`)
- Store every monetary amount as integer `bigint` minor units (`IDR` exponent `0`; `USD`, `SGD`, `EUR`, `AUD` exponent `2`). Never use floating-point math for money.
- Implement `calculateInvoiceTotals()` using `decimal.js-light` with half-up rounding:
  - `subtotal = Σ round_half_up(qty × unit_price)`
  - `discount_total` (% × 1000 or fixed minor units, capped at subtotal)
  - `taxable = subtotal - discount_total`
  - Additive taxes (e.g., PPN 11%) add to `tax_total`; withholding taxes (e.g., PPh 23 2%) subtract from `tax_total`
  - `total = taxable + tax_total`; `amount_due = total - amount_paid`
- Always recompute totals server-side inside Server Actions; unit tests verify the exact §9 case (`15,000,000` subtotal, `10%` discount, `+11%` PPN, `-2%` PPh 23 → `total = 14,715,000`).

### 3. Shipped Features (MVP + v1.1 in `docs/01-PRD.md`)
- **Marketing & Legal (`/`, `/pricing`, `/privacy`, `/terms`):** Upright serif hero (*"Get paid like you mean it."*), matched pill pair, 4 floating product artifacts (**Winston Studio**, `WJ` avatar), 3-column Neutral feature cards, 2-column local payments showcase, single Peach testimonial card, pricing teaser, footer linking bilingual EN/ID `/privacy` & `/terms` (UU PDP & Xendit KYC ready).
- **Auth & 3-Step Onboarding (`/login`, `/onboarding`):** Magic link + Google OAuth + automatic Demo Mode fallback, business profile + logo upload, invoice defaults (IDR, 14 days, `INV`, EN/ID), bank account & online payments toggle.
- **Dashboard (`/app/dashboard`):** Upright serif greeting (*"Good morning, Winston."*), 4 floating KPI cards, 6-month Sienna/Dark-Peach revenue line chart (no gridlines), Recent invoices, Top clients, and Peach empty-state card.
- **Clients (`/app/clients`, `/app/clients/[id]`):** Search, sort by outstanding, create/edit dialog (with phone for WhatsApp), soft archive, client detail with billed/paid/outstanding totals.
- **Invoices, WhatsApp Sharing & Tax CSV (`/app/invoices/*`, `lib/whatsapp.ts`, `lib/csv.ts`):**
  - 2-column desktop editor with sticky A4 `InvoiceDocument` preview, `@dnd-kit` reorder, discount + PPN/PPh taxes, autosave, sequential race-safe numbering, duplicate, void, activity timeline.
  - **WhatsApp Invoice Sharing (`wa.me`):** `lib/whatsapp.ts` Indonesian phone normalization + polite EN/ID invoice & overdue reminder links in Invoice Detail & Send dialog.
  - **Monthly Tax-Ready CSV Export:** Month filter + Export CSV button on Invoices List calling `GET /api/invoices/export` (`lib/csv.ts`: UTF-8 BOM, formula-injection safe, split PPN additive & PPh withholding columns).
- **PDF, Email, Public Page & Rate Limiting (`/i/[token]`, `/api/*`, `lib/rate-limit.ts`):**
  - Server-rendered A4 PDF via `@react-pdf/renderer`, Resend bilingual emails, `/i/[token]` public page with `noindex`, 256-bit base64url token, automatic `viewed` tracking, Paid/Void states, bank details.
  - **Upstash Redis Rate Limiting:** `lib/rate-limit.ts` REST fixed-window limiter active on `/api/public/[token]/pay` and `/api/public/[token]/pdf`.
- **Payments (`/api/public/[token]/pay`, `/api/webhooks/{xendit,stripe}`):** IDR → Xendit Invoice API v2; USD/SGD/EUR/AUD → Stripe Checkout; Demo Mode fallback via `/api/public/[token]/demo-pay`; idempotent webhooks via `payment_events` & `apply_online_payment`; `/i/[token]/thanks` polling `/api/public/[token]/status`; manual & partial payments.
- **Settings & UU PDP Account Controls (`/app/settings`):** Profile, Invoices, Payments, Taxes, Account (EN/ID language, `GET /api/account/export` full JSON data portability, `POST /api/account/delete` cascading deletion with `DELETE` confirmation modal, sign out).
- **Editorial Dark Mode (`components/ui/ThemeToggle.tsx`):** Floating circular bottom-right Sun/Moon toggle button switching seamlessly across every marketing, app, and public page.

---

## Verification Protocol

After every change:
- Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.
- Fix all errors before shipping.
- Verify EN + ID copy, Light + Editorial Dark Mode, and responsive behavior at 360px and 1280px.
