# Tagihin — Implementation Plan

![Implementation timeline](./06-Implementation-Plan.png)

| Field | Value |
|---|---|
| Version | 1.0 (MVP) |
| Date | 24 December 2026 |
| Duration | **6 weeks** (30 working days), 1 full-stack developer (+ AI coding agent) |
| Target launch | Week of 8 February 2027 (public beta) |
| Related | [PRD](./01-PRD.md) · [TRD](./02-TRD.md) · [App Flow](./03-App-Flow.md) · [Design Brief](./04-Design-Brief.md) · [Backend Schema](./05-Backend-Schema.md) · [Web Dev Prompt](../WEB_DEV_PROMPT.md) |

---

## 1. Timeline overview

| Phase | Name | Weeks | Days | Key deliverable |
|---|---|---|---|---|
| 0 | Foundation & setup | W1 | 1–2 | Repo, tooling, Supabase, CI, env |
| 1 | Design system & landing page | W1 | 3–5 | Steep tokens, UI primitives, marketing landing |
| 2 | Auth, onboarding & settings | W2 | 6–10 | Sign-in, 3-step onboarding, settings tabs |
| 3 | Clients & invoice engine | W3 | 11–15 | Clients CRUD, invoice editor, totals, numbering |
| 4 | Documents & delivery | W4 | 16–20 | PDF, email sending, public invoice page |
| 5 | Payments | W5 | 21–25 | Xendit + Stripe links, webhooks, manual payments |
| 6 | Dashboard, i18n, QA & launch | W6 | 26–30 | Dashboard, EN/ID, a11y, tests, production deploy |

```mermaid
flowchart LR
  P0["P0 Foundation - D1-2"] --> P1["P1 Design system + Landing - D3-5"]
  P1 --> P2["P2 Auth + Onboarding + Settings - W2"]
  P2 --> P3["P3 Clients + Invoice engine - W3"]
  P3 --> P4["P4 PDF + Email + Public page - W4"]
  P4 --> P5["P5 Payments - W5"]
  P5 --> P6["P6 Dashboard + i18n + QA + Launch - W6"]
```

## 2. Phases in detail

### Phase 0 — Foundation & setup (Days 1–2)
| # | Task | Output |
|---|---|---|
| 0.1 | `pnpm create next-app` (TS, App Router, ESLint, Tailwind v4, `src/` off) | Repo skeleton |
| 0.2 | Add Prettier, `prettier-plugin-tailwindcss`, strict tsconfig, path alias `@/*` | Lint/format |
| 0.3 | Supabase project + CLI, `supabase init`, local Docker stack | Local DB |
| 0.4 | Env validation with `@t3-oss/env-nextjs`; `.env.example` | Safe config |
| 0.5 | `lib/supabase/{server,client,admin}.ts` with `@supabase/ssr`; middleware for session refresh | Auth plumbing |
| 0.6 | `next-intl` setup with `en` and `id`, `messages/*.json` | i18n base |
| 0.7 | GitHub Actions: lint, typecheck, unit test; Vercel project linked with preview deploys | CI/CD |
| 0.8 | Sentry + Vercel Analytics | Observability |

**Acceptance:** `pnpm dev` runs; preview deploy on PR; CI green; `/en` and `/id` render a placeholder.

### Phase 1 — Design system & landing page (Days 3–5)
| # | Task | Output |
|---|---|---|
| 1.1 | `styles/globals.css` `@theme` tokens copied from STEEP DESIGN.md + additions (`--color-hairline`, `--color-slate-gray-aa`) | Tokens |
| 1.2 | Fonts via `next/font/google`: Source Serif 4 (400, 400 italic) → `--font-signifier`; Inter variable → `--font-sohne` | Typography |
| 1.3 | Primitives: `Button` (filled, ghost, sizes), `TextLink`, `IconButton`, `Input`, `Textarea`, `Select`, `Combobox`, `Card` (neutral, peach, artifact), `Badge` (7 statuses), `Tabs`, `Dialog`, `Toast`, `Skeleton`, `Avatar`, `Tag` | `components/ui/*` |
| 1.4 | `/dev/ui` kitchen-sink page (dev only) showing every component & state | Visual QA page |
| 1.5 | Landing: Nav, Hero (serif display + italic word, pill pair, 4 floating artifacts), Features (3 neutral cards), Payments section (2-col), Peach testimonial, Pricing teaser, Final CTA, Footer | `/` |
| 1.6 | Motion: staggered artifact entrance, idle float, `prefers-reduced-motion` | Polish |

**Acceptance:** Landing matches Design Brief §5.1 at 360/768/1280px; Lighthouse ≥ 90; zero axe serious issues; only one peach element on page.

### Phase 2 — Auth, onboarding & settings (Week 2)
| # | Task | Output |
|---|---|---|
| 2.1 | Migration `0001_init.sql`: enums, currencies, profiles, businesses, bank_accounts, tax_rates, triggers, RLS (per [Backend Schema](./05-Backend-Schema.md)) | DB v1 |
| 2.2 | Login page: magic link + Google OAuth; `/auth/callback` route; Resend SMTP for auth emails | Sign-in |
| 2.3 | Middleware guards: `/app/*` requires session; no business → `/onboarding` | Routing |
| 2.4 | Onboarding 3 steps (Business, Invoice defaults, Payment details) with zod + react-hook-form; logo upload to `logos` bucket | Onboarding |
| 2.5 | App shell: top bar nav, avatar menu, mobile bottom tabs | Layout |
| 2.6 | Settings tabs: Profile, Invoices (prefix, terms, notes, terms text), Payments (bank accounts CRUD, online payments toggle), Taxes (CRUD, default, withholding), Account (language, sign out, delete account) | Settings |
| 2.7 | RLS tests: user A cannot read/write user B rows | Security tests |

**Acceptance:** New user completes onboarding in < 90 s; returning user lands on dashboard; RLS tests pass.

### Phase 3 — Clients & invoice engine (Week 3)
| # | Task | Output |
|---|---|---|
| 3.1 | Migration `0002_invoices.sql`: clients, invoices, invoice_items, invoice_taxes, invoice_events, `next_invoice_number()` | DB v2 |
| 3.2 | `lib/money.ts` (minor units, exponent map, formatting, half-up rounding) + tests | Money |
| 3.3 | `lib/totals.ts` `calculateInvoiceTotals()` + exhaustive unit tests (IDR/USD, % and fixed discount, additive + withholding taxes) | Totals |
| 3.4 | Clients list (search, sort, archive), client dialog, client detail with totals | Clients |
| 3.5 | Invoice editor: client combobox with inline create, dates, currency, line items with dnd-kit reorder, discount, taxes, notes/terms, live preview (`InvoiceDocument`), autosave (debounced Server Action) | Editor |
| 3.6 | Server Actions: `createInvoice`, `updateInvoice`, `deleteDraft`, `duplicateInvoice` (P1) — always recompute totals server-side | Mutations |
| 3.7 | Invoices list: status tabs, search, overdue derivation, pagination (25/page) | List |
| 3.8 | Invoice detail: header, actions, document preview, activity timeline | Detail |

**Acceptance:** Example in Backend Schema §9 produces `total = 14.715.000`; numbers are sequential with no duplicates under 20 concurrent creates; editor usable on 360px.

### Phase 4 — Documents & delivery (Week 4)
| # | Task | Output |
|---|---|---|
| 4.1 | `InvoicePdf.tsx` with `@react-pdf/renderer`, registered TTF fonts, A4, peach Amount-due callout, Paid/Void stamps | PDF |
| 4.2 | `/api/invoices/[id]/pdf` + caching in `invoice-pdfs` bucket keyed by `updated_at` | PDF route |
| 4.3 | React Email templates: invoice-sent, invoice-reminder (EN/ID, Steep styling) | Emails |
| 4.4 | Send dialog + `sendInvoice` action: snapshot business/client, status → sent, email via Resend with PDF attachment, `email_logs`, event | Sending |
| 4.5 | Send reminder action + `last_reminded_at` | Reminders |
| 4.6 | Public page `/i/[token]` (service-role DTO, noindex), viewed tracking (skip if owner), Paid/Void states, bank details, `/api/public/[token]/pdf` | Public page |
| 4.7 | Copy link, regenerate link, void invoice flows | Actions |
| 4.8 | Rate limiting on public routes and send actions (Upstash) | Abuse control |

**Acceptance:** Email arrives with correct PDF (EN & ID); public page loads < 500 ms TTFB; viewing as payer sets "Viewed"; regenerated link invalidates old link.

### Phase 5 — Payments (Week 5)
| # | Task | Output |
|---|---|---|
| 5.1 | Migration `0003_payments.sql`: payments, payment_links, payment_events, `recalc_invoice_payment_state`, `apply_online_payment`, triggers | DB v3 |
| 5.2 | `PaymentProvider` interface; `xendit.ts` (Invoice API v2) and `stripe.ts` (Checkout) | Providers |
| 5.3 | `/api/public/[token]/pay`: reuse pending link if amount unchanged, else create; redirect to hosted page | Pay now |
| 5.4 | Webhooks `/api/webhooks/xendit` (callback token) and `/api/webhooks/stripe` (signature) → idempotent `apply_online_payment` | Webhooks |
| 5.5 | Thanks page with status polling | Post-pay UX |
| 5.6 | Record payment dialog (partial), delete payment, payments list on detail | Manual payments |
| 5.7 | Emails: invoice-paid-owner, payment-receipt | Notifications |
| 5.8 | Expire pending links on edit/void | Consistency |
| 5.9 | Integration tests with fixture payloads, duplicate delivery, currency mismatch | Tests |

**Acceptance:** Xendit test-mode QRIS/VA payment marks invoice Paid within 5 s of webhook; duplicate webhook creates one payment; Stripe test card works for USD invoice; partial manual payment → Partially paid.

### Phase 6 — Dashboard, i18n, QA & launch (Week 6)
| # | Task | Output |
|---|---|---|
| 6.1 | RPCs `get_dashboard_summary`, `get_monthly_revenue`; dashboard KPIs, revenue chart (Sienna line), recent invoices, top clients, empty state (peach card) | Dashboard |
| 6.2 | pg_cron `mark_overdue_invoices` (+ Vercel Cron fallback route) | Overdue |
| 6.3 | Complete EN/ID translations, locale-aware formatting audit, language switcher | i18n |
| 6.4 | Seed script with demo data | Demo |
| 6.5 | Playwright E2E for release flow (EN + ID, desktop + mobile); axe checks; visual snapshots | QA |
| 6.6 | Performance pass: bundle analysis, image/font optimization, Lighthouse ≥ 90 | Perf |
| 6.7 | Security pass: CSP, headers, secrets review, RLS re-test, webhook replay test | Security |
| 6.8 | Production: Supabase prod project + PITR, live Xendit/Stripe keys, Resend domain (SPF/DKIM/DMARC), `tagihin.id` DNS, `supabase db push` | Launch |
| 6.9 | Privacy policy & terms pages (EN/ID), PDP data export/delete | Compliance |

**Acceptance:** All PRD §9 release criteria met.

## 3. Milestones

| Milestone | Date (end of) | Demo |
|---|---|---|
| M1 — Looks like Tagihin | Day 5 | Landing page + UI kit on preview URL |
| M2 — Can sign in | Day 10 | Onboarding → empty dashboard |
| M3 — Can invoice | Day 15 | Create invoice with live preview |
| M4 — Can deliver | Day 20 | Email + public link + PDF |
| M5 — Can get paid | Day 25 | Pay with Xendit/Stripe test mode |
| M6 — Launch | Day 30 | Production public beta |

## 4. Dependencies & critical path
- **Critical path:** Schema (2.1, 3.1) → Totals engine (3.3) → Editor (3.5) → Send/Public page (4.4, 4.6) → Payments (5.3, 5.4) → E2E (6.5).
- **External lead times — start in Week 1:** Xendit account verification (KYC 3–7 days), Stripe account, Resend domain verification, domain `tagihin.id` purchase.
- Licensed fonts are **not** a dependency (substitutes chosen).

## 5. Risks & mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Xendit KYC delayed | Medium | High | Build against test mode; launch with "bank transfer + Stripe" if live keys not ready |
| Rounding/total bugs | Medium | High | Pure totals function, property-based tests, server recompute |
| PDF/web visual drift | Medium | Medium | Shared design constants; visual snapshot test of PDF page 1 (rasterized) |
| Webhook race with redirect | High | Low | Thanks page polling; idempotent processing |
| Email deliverability | Medium | Medium | Verified domain, plain-text part, avoid spammy copy |
| Scope creep (recurring, teams) | High | Medium | Strict P0 list; backlog for v2 |

## 6. Definition of Done (every task)
- Types pass, lint clean, unit tests for logic, no console errors.
- EN + ID strings in `messages/`, no hard-coded copy.
- Matches Design Brief tokens (no ad-hoc colors, radii, or shadows).
- Keyboard accessible; axe clean.
- Works at 360px and 1280px.
- RLS considered for any new table.

## 7. Post-MVP backlog (v2)
1. Recurring invoices (weekly/monthly schedules)
2. Automatic reminders (3 days before, on due date, 7 days after)
3. Team workspaces (`business_members`, roles: owner, admin, viewer)
4. xenPlatform / Stripe Connect so payouts go directly to each business
5. Quotes → invoice conversion
6. AI quick-create composer ("Bill Acme Rp 5 jt for brand design…")
7. FX conversion on dashboard; e-Faktur export
