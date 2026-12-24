# Tagihin — Implementation Plan

![Implementation timeline](./06-Implementation-Plan.png)

| Field | Value |
|---|---|
| Product | **Tagihin™ — Built by Winston Juliand** |
| Version | 1.1 (MVP + v1.1 Shipped) |
| Date | 24 December 2026 |
| Status | **Phases 0–7 Complete** — Live on [`tagihin-wjs.vercel.app`](https://tagihin-wjs.vercel.app) + Supabase `tagihin-prod` |
| Duration | 6-week MVP roadmap + v1.1 polish, local workflows & compliance release |
| Related | [PRD](./01-PRD.md) · [TRD](./02-TRD.md) · [App Flow](./03-App-Flow.md) · [Design Brief](./04-Design-Brief.md) · [Backend Schema](./05-Backend-Schema.md) · [Web Dev Prompt](../WEB_DEV_PROMPT.md) |

---

## 1. Timeline overview

| Phase | Name | Scope | Status | Key deliverable |
|---|---|---|---|---|
| 0 | Foundation & setup | W1 · D1–2 | ✓ Complete | Repo, tooling, Supabase, CI, env, Demo Mode repository |
| 1 | Design system & landing page | W1 · D3–5 | ✓ Complete | Steep tokens, UI primitives, marketing landing |
| 2 | Auth, onboarding & settings | W2 · D6–10 | ✓ Complete | Sign-in, 3-step onboarding, settings tabs, RLS |
| 3 | Clients & invoice engine | W3 · D11–15 | ✓ Complete | Clients CRUD, invoice editor, totals, numbering |
| 4 | Documents & delivery | W4 · D16–20 | ✓ Complete | A4 PDF, email sending, public invoice page |
| 5 | Payments | W5 · D21–25 | ✓ Complete | Xendit + Stripe links, webhooks, manual & demo payments |
| 6 | Dashboard, i18n, QA & launch | W6 · D26–30 | ✓ Complete | Dashboard, EN/ID, a11y, tests, `tagihin-wjs.vercel.app` deploy |
| 7 | **v1.1 Local workflows, Dark Mode & UU PDP** | v1.1 | ✓ Complete | WhatsApp (`wa.me`), Tax CSV, Editorial Dark Mode, `/privacy`, `/terms`, account export/delete, Upstash Redis |

```mermaid
flowchart LR
  P0["✓ P0 Foundation"] --> P1["✓ P1 Design + Landing"]
  P1 --> P2["✓ P2 Auth + Onboarding"]
  P2 --> P3["✓ P3 Clients + Invoices"]
  P3 --> P4["✓ P4 PDF + Email + Public"]
  P4 --> P5["✓ P5 Payments"]
  P5 --> P6["✓ P6 Dashboard + Launch"]
  P6 --> P7["✓ P7 v1.1 Dark Mode + WA + CSV + UU PDP"]
```

## 2. Phases in detail

### Phase 0 — Foundation & setup ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 0.1 | Next.js 15 (TS strict, App Router, ESLint, Tailwind v4) | Repo skeleton | ✓ |
| 0.2 | Strict tsconfig, path alias `@/*`, Vitest | Tooling | ✓ |
| 0.3 | Supabase project `tagihin-prod` + SQL migrations | Database | ✓ |
| 0.4 | Env config (`lib/env.ts`) + automatic Demo Mode detection | Safe config | ✓ |
| 0.5 | `lib/supabase/{server,client,admin}.ts` + `lib/data/repository.ts` | Auth & data plumbing | ✓ |
| 0.6 | `next-intl` v4 setup with `en` and `id`, `messages/*.json` | i18n base | ✓ |
| 0.7 | Vercel deployment (`tagihin-wjs.vercel.app`) | CI/CD | ✓ |

### Phase 1 — Design system & landing page ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 1.1 | `styles/globals.css` Steep `@theme` tokens (`--color-hairline`, `--color-slate-gray-aa`) | Tokens | ✓ |
| 1.2 | Fonts via `next/font/google`: Source Serif 4 (upright 400) + Inter variable | Typography | ✓ |
| 1.3 | Steep primitives (`components/ui/*`): Button, Card, Input, Badge, Tabs, Dialog, Toast, Skeleton, Avatar, Logo | UI kit | ✓ |
| 1.4 | `/dev/ui` kitchen-sink page showing every component & state | Visual QA page | ✓ |
| 1.5 | Landing: Nav, upright Hero, 4 floating artifacts (**Winston Studio**, `WJ` avatar), Features, Payments, Peach testimonial, Pricing, Footer | `/` | ✓ |
| 1.6 | Motion: `steep-float` idle float, `prefers-reduced-motion` | Polish | ✓ |

### Phase 2 — Auth, onboarding & settings ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 2.1 | Migration `0001_init.sql`: enums, currencies, profiles, businesses, bank_accounts, tax_rates, triggers, RLS | DB v1 | ✓ |
| 2.2 | Login page: magic link + Google OAuth; `/auth/callback` route | Sign-in | ✓ |
| 2.3 | Guards: `/app/*` session check + seamless Demo Mode fallback | Routing | ✓ |
| 2.4 | Onboarding 3 steps (Business, Invoice defaults, Payment details) + `/api/onboarding` | Onboarding | ✓ |
| 2.5 | App shell: top bar nav, avatar menu, mobile bottom tabs | Layout | ✓ |
| 2.6 | Settings tabs: Profile, Invoices, Payments, Taxes, Account | Settings | ✓ |

### Phase 3 — Clients & invoice engine ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 3.1 | Migration `0002_invoices.sql`: clients, invoices, invoice_items, invoice_taxes, invoice_events, `next_invoice_number()` | DB v2 | ✓ |
| 3.2 | `lib/money.ts` (minor units, formatting, half-up rounding) + unit tests | Money | ✓ |
| 3.3 | `lib/totals.ts` `calculateInvoiceTotals()` + unit tests (exact §9 `14.715.000` verification) | Totals | ✓ |
| 3.4 | Clients list (search, sort, archive), client dialog, client detail with totals | Clients | ✓ |
| 3.5 | Invoice editor: inline client create, dates, currency, `@dnd-kit` line items, discount, PPN/PPh taxes, sticky live `InvoiceDocument` preview, autosave | Editor | ✓ |
| 3.6 | Server Actions (`app/actions/invoices.ts`): create, update, delete draft, duplicate — server recomputed | Mutations | ✓ |
| 3.7 | Invoices list & detail: status tabs, search, activity timeline, void flow | List & Detail | ✓ |

### Phase 4 — Documents & delivery ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 4.1 | `lib/pdf/InvoicePdf.tsx` with `@react-pdf/renderer`, A4 layout, peach Amount-due callout, Paid/Void stamps | PDF | ✓ |
| 4.2 | `/api/invoices/[id]/pdf` & `/api/public/[token]/pdf` | PDF routes | ✓ |
| 4.3 | Bilingual EN/ID email templates (`lib/email/templates.ts`) + Resend sender (`lib/email/send.ts`) | Emails | ✓ |
| 4.4 | Send dialog + reminder action + `last_reminded_at` | Sending | ✓ |
| 4.5 | Public page `/i/[token]` (service-role DTO, `noindex`, viewed tracking, Paid/Void states, bank details) | Public page | ✓ |
| 4.6 | Copy link, regenerate link, void invoice flows | Actions | ✓ |

### Phase 5 — Payments ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 5.1 | Migration `0003_payments.sql`: payments, payment_links, payment_events, `recalc_invoice_payment_state`, `apply_online_payment` | DB v3 | ✓ |
| 5.2 | `PaymentProvider` interface; `xendit.ts` (Invoice API v2) and `stripe.ts` (Checkout) | Providers | ✓ |
| 5.3 | `/api/public/[token]/pay`, `/api/public/[token]/demo-pay`, `/api/public/[token]/status` | Pay now | ✓ |
| 5.4 | Verified idempotent webhooks `/api/webhooks/xendit` & `/api/webhooks/stripe` | Webhooks | ✓ |
| 5.5 | Thanks page `/i/[token]/thanks` with live status polling | Post-pay UX | ✓ |
| 5.6 | Record manual/partial payment dialog, delete payment, payments list | Manual payments | ✓ |

### Phase 6 — Dashboard, i18n, QA & production launch ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 6.1 | Dashboard KPIs (`get_dashboard_summary`), 6-month Sienna revenue chart (`get_monthly_revenue`), recent invoices, top clients, empty state | Dashboard | ✓ |
| 6.2 | `pg_cron` `mark_overdue_invoices` + Vercel Cron route `/api/cron/mark-overdue` | Overdue | ✓ |
| 6.3 | Complete EN/ID translations (`messages/en.json`, `messages/id.json`), language switcher | i18n | ✓ |
| 6.4 | Seed script (`supabase/seed.sql`) & `lib/demo-store.ts` with **Winston Studio** demo data | Demo | ✓ |
| 6.5 | Production deploy on Vercel (`tagihin-wjs.vercel.app`) + Supabase `tagihin-prod` | Launch | ✓ |

### Phase 7 — v1.1 Polish, Local Workflows & Compliance ✓ Complete
| # | Task | Output | Status |
|---|---|---|---|
| 7.1 | **Editorial Dark Mode & Typography Polish:** Warm charcoal (`#111214` / `#181a1f` / `#1d1f24`), `#f4f4f6` ink, `#38231a`/`#f6cdb4` peach accent, floating circular Sun/Moon toggle (`ThemeToggle.tsx`), upright `Tagihin` wordmark (no italic `n`) & upright display headlines | `styles/globals.css`, `ThemeToggle.tsx`, `Logo.tsx` | ✓ |
| 7.2 | **WhatsApp Invoice Sharing (`wa.me`):** Indonesian phone normalization + polite EN/ID invoice & overdue reminder messages in Invoice Detail & Send dialog | `lib/whatsapp.ts`, `InvoiceDetailClient.tsx`, `InvoiceDialogs.tsx` | ✓ |
| 7.3 | **Monthly Tax-Ready CSV Export:** UTF-8 BOM, formula-injection-safe CSV with split PPN additive & PPh withholding columns + Month filter & Export CSV button | `lib/csv.ts`, `GET /api/invoices/export`, `InvoicesListClient.tsx` | ✓ |
| 7.4 | **UU PDP & Xendit KYC Compliance:** Bilingual `/privacy` & `/terms` pages in footer, full JSON data export, cascading account deletion with `DELETE` confirmation modal | `/privacy`, `/terms`, `/api/account/export`, `/api/account/delete`, `SettingsClient.tsx` | ✓ |
| 7.5 | **Upstash Redis Rate Limiting:** Fixed-window REST pipeline (`INCR` + `EXPIRE NX`) active on `/api/public/[token]/pay` & `/api/public/[token]/pdf` | `lib/rate-limit.ts` | ✓ |
| 7.6 | **Automatic Demo Mode Fallback:** Seamless switch between live Supabase/Xendit/Resend/Upstash and persistent local Demo Mode | `lib/demo-store.ts`, `lib/data/repository.ts` | ✓ |

## 3. Milestones

| Milestone | Scope | Status | Deliverable |
|---|---|---|---|
| M1 — Looks like Tagihin | Phase 0–1 | ✓ Complete | Landing page + Steep UI kit |
| M2 — Can sign in | Phase 2 | ✓ Complete | Auth + 3-step onboarding → dashboard |
| M3 — Can invoice | Phase 3 | ✓ Complete | Clients + editor + live preview + numbering |
| M4 — Can deliver | Phase 4 | ✓ Complete | Email with PDF + public link + viewed status |
| M5 — Can get paid | Phase 5 | ✓ Complete | Xendit & Stripe + manual & demo payments |
| M6 — Production launch | Phase 6 | ✓ Complete | Dashboard, EN/ID, live on `tagihin-wjs.vercel.app` + `tagihin-prod` |
| **M7 — v1.1 Release** | **Phase 7** | **✓ Complete** | **Dark Mode, WhatsApp `wa.me`, Tax CSV, UU PDP export/delete, `/privacy` & `/terms`, Upstash rate limit** |

## 4. Definition of Done (enforced on every release)
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` pass cleanly with zero console errors.
- EN + ID strings complete in `messages/en.json` and `messages/id.json` — zero hard-coded copy.
- Exact Steep tokens in both Light Paper and Editorial Dark Mode (upright wordmark & display serif, single rationed peach accent).
- Keyboard accessible, axe clean, verified at 360px mobile and 1280px desktop.
- RLS enforced on all 14 tables; public routes protected by Upstash Redis rate limiting.

## 5. Post-v1.1 backlog (v2)
1. Recurring invoices (weekly/monthly schedules)
2. Automatic scheduled reminders (3 days before, on due date, 7 days after)
3. Team workspaces (`business_members`, roles: owner, admin, viewer)
4. xenPlatform / Stripe Connect so payouts go directly to each business
5. Quotes → invoice conversion
6. AI quick-create composer ("Bill PT Acme Rp 14,7 jt for brand identity…")
7. FX conversion on dashboard; direct DJP e-Faktur integration
