# Tagihin — Product Requirements Document (PRD)

> **Invoices, written like letters.** An editorial invoicing tool for Indonesian freelancers and small businesses.

![PRD overview](./01-PRD.png)

| Field | Value |
|---|---|
| Product | Tagihin (from Bahasa Indonesia *tagih* — "to bill / to collect") |
| Document owner | Product |
| Version | 1.0 (MVP) |
| Date | 24 December 2026 |
| Status | Approved for build |
| Related docs | [TRD](./02-TRD.md) · [App Flow](./03-App-Flow.md) · [Design Brief](./04-Design-Brief.md) · [Backend Schema](./05-Backend-Schema.md) · [Implementation Plan](./06-Implementation-Plan.md) |

---

## 1. Summary

Tagihin lets a freelancer or small business create a polished invoice in under three minutes, send it by email with a shareable link, and get paid online through QRIS, virtual accounts, e-wallets or cards. A quiet dashboard shows what is outstanding, overdue and paid.

The product follows the **Steep** visual language (see [STEEP DESIGN.md](../STEEP%20DESIGN.md)): serif headlines on warm white paper, pill controls, soft 24px cards, and one rationed peach accent. Invoicing should feel calm and professional, not like accounting software.

## 2. Problem

| # | Problem | Evidence / observation |
|---|---|---|
| P1 | Indonesian freelancers still bill with Word/Excel templates or WhatsApp messages. Invoices look inconsistent and amateur. | Common practice in the creative and service sectors |
| P2 | Chasing payment is awkward (*sungkan*). There is no neutral, professional way to remind a client. | Payment is often 30–60+ days late |
| P3 | Clients want to pay in the way they already use (QRIS, VA, e-wallet). Manual transfers need proof screenshots and manual matching. | Local payment habits are fragmented |
| P4 | Existing tools (global SaaS) are USD-first, expensive, and don't handle IDR formatting, NPWP, PPN or local payment methods. | Feature gaps in global tools |
| P5 | Owners have no single view of cash owed to them. | Data spread across chats, sheets and bank apps |

## 3. Goals & non-goals

### Goals (MVP)
1. **G1 — Fast creation:** first invoice created and sent in ≤ 3 minutes after sign-up.
2. **G2 — Get paid online:** clients can pay an invoice from a public link with local methods (Xendit) or international cards (Stripe).
3. **G3 — Professional output:** every invoice has a beautiful web view and a matching PDF.
4. **G4 — Clarity:** one dashboard showing outstanding, overdue, and paid amounts plus a 6-month revenue trend.
5. **G5 — Local fit:** IDR by default, multi-currency, NPWP, configurable taxes (PPN, PPh), English + Bahasa Indonesia UI.

### Non-goals (MVP; candidates for v2)
- Recurring invoices and subscription billing
- Automatic, scheduled payment reminders (MVP has a manual "Send reminder" button)
- Team / multi-user workspaces and roles
- Quotes / estimates, expenses, time tracking
- e-Faktur (DJP) integration and full accounting/ledger
- Native mobile apps (the web app is responsive)

## 4. Target users & personas

| Persona | Profile | Jobs to be done | Pain today |
|---|---|---|---|
| **Raka — Freelance designer** (primary) | 27, Jakarta, 6–12 clients/month, local and overseas | Bill local clients in IDR and overseas clients in USD; look professional | Word templates, manual currency formatting, late payment |
| **Sari — Small business owner** (primary) | 38, Bandung, runs a catering/agency business, 20–60 invoices/month | Track who owes what; apply PPN; send invoices quickly | Spreadsheets; no overview; payment matching by screenshot |
| **Budi — Client finance staff** (secondary, payer) | Receives invoices from vendors | Open the invoice, download PDF for records, pay with company VA or QRIS | Unclear invoices, missing bank details, no PDF |

## 5. Scope — features & priorities

Priority: **P0** = must ship for MVP · **P1** = ship if time allows in MVP · **P2** = post-MVP.

| ID | Feature | Priority | Description |
|---|---|---|---|
| F1 | Marketing landing page | P0 | Steep-style editorial hero with floating product artifacts, features, pricing teaser, CTA |
| F2 | Authentication | P0 | Email magic link + Google OAuth (Supabase Auth) |
| F3 | Onboarding & business profile | P0 | Business name, logo, address, NPWP, default currency, payment terms, invoice prefix, bank accounts, language |
| F4 | Clients | P0 | Create, edit, archive, search clients; per-client currency and contacts |
| F5 | Invoices CRUD | P0 | Line items, quantity, unit price, invoice-level discount (% or fixed), multiple taxes (additive e.g. PPN or withholding e.g. PPh 23), notes, terms, due date |
| F6 | Invoice numbering | P0 | Auto sequential per business, configurable prefix (e.g. `INV-2026-0001`) |
| F7 | Invoice statuses | P0 | Draft → Sent → Viewed → Partially paid → Paid; Overdue (derived); Void |
| F8 | PDF export | P0 | Pixel-consistent PDF that matches the web view; download from app and public page |
| F9 | Email sending | P0 | Send invoice email with public link and PDF attachment; manual reminder; CC support |
| F10 | Public invoice page | P0 | Unguessable link `/i/{token}`; view, download PDF, pay; records "viewed" |
| F11 | Online payment | P0 | Xendit (QRIS, VA, e-wallets, cards) for IDR; Stripe Checkout for USD/SGD/EUR/AUD; webhooks auto-mark paid |
| F12 | Manual payment recording | P0 | Record bank transfer/cash payments, partial payments supported |
| F13 | Dashboard analytics | P0 | KPIs (outstanding, overdue, paid this month, avg days-to-pay), 6-month revenue chart, recent invoices, top clients |
| F14 | i18n & currency | P0 | EN + ID UI; locale-aware number/date formatting; currencies IDR, USD, SGD, EUR, AUD |
| F15 | Settings | P0 | Business profile, bank accounts, tax rates, invoice defaults, payment providers on/off, language |
| F16 | Duplicate invoice | P1 | Copy an existing invoice into a new draft |
| F17 | Activity timeline | P1 | Per-invoice history (created, sent, viewed, paid…) |
| F18 | CSV export | P1 | Export invoices list |
| F19 | Recurring invoices, auto reminders, teams | P2 | See non-goals |

## 6. Functional requirements

### F2–F3 Auth & onboarding
- FR-2.1 A user can sign up / sign in with email magic link or Google.
- FR-2.2 On first sign-in the user is redirected to a 3-step onboarding: (1) Business, (2) Invoice defaults, (3) Payment details. Steps can be skipped except the business name.
- FR-3.1 Logo upload: PNG/JPG/SVG, ≤ 2 MB, stored in Supabase Storage.
- FR-3.2 Default currency (IDR), default payment terms (14 days), invoice prefix (`INV`), language (EN/ID).

### F4 Clients
- FR-4.1 Fields: name (required), company, email (required to send), CC emails, phone, address, NPWP, default currency, notes.
- FR-4.2 Clients list with search by name/company/email, sort by outstanding amount.
- FR-4.3 Archive (soft delete). A client with invoices cannot be hard-deleted.
- FR-4.4 Client detail shows totals (billed, paid, outstanding) and their invoices.

### F5–F7 Invoices
- FR-5.1 Create from the invoice editor: choose/create client inline, issue date (today), due date (issue + terms), currency (client default → business default).
- FR-5.2 Line items: description, quantity (up to 3 decimals), unit price; reorder by drag; add/remove.
- FR-5.3 Totals: `subtotal = Σ(qty × unit_price)`; discount applied on subtotal; each tax computed on `subtotal − discount`; additive taxes increase total, withholding taxes decrease total; rounding to currency minor unit (IDR = 0 decimals) with half-up rounding.
- FR-5.4 Live preview of the invoice document while editing (desktop: side-by-side; mobile: toggle).
- FR-5.5 Drafts autosave every 3 seconds of inactivity.
- FR-5.6 Sent invoices can still be edited; editing a sent invoice shows a warning and logs an event. Paid and void invoices are read-only.
- FR-6.1 Number assigned when the invoice is created; unique per business; never reused (voids keep their number).
- FR-7.1 `overdue` is shown when `due_date < today` and the invoice is not paid/void. A daily job also persists the flag for reporting.
- FR-7.2 Void requires confirmation and a reason; void invoices cannot be paid.

### F8–F10 Delivery
- FR-8.1 PDF generated on demand server-side and cached until the invoice changes.
- FR-9.1 Send dialog: To (client email), CC, subject and message prefilled from template; attach PDF toggle (default on).
- FR-9.2 Sending sets status `sent` (if draft) and `sent_at`; reminders log `reminder_sent`.
- FR-10.1 Public page shows business branding, invoice details, amount due, payment options, bank transfer details, and a Download PDF button.
- FR-10.2 First view by a non-owner sets `viewed_at` and status `viewed` (if `sent`).
- FR-10.3 Tokens are ≥ 128-bit random; owner can regenerate the link (old link stops working).

### F11–F12 Payments
- FR-11.1 "Pay now" creates (or reuses an unexpired) payment link for the current `amount_due`.
- FR-11.2 IDR → Xendit Invoice (QRIS, VA BCA/BNI/BRI/Mandiri/Permata, OVO/DANA/ShopeePay/LinkAja, cards). Non-IDR → Stripe Checkout (cards).
- FR-11.3 Webhooks are verified, idempotent, and create a `payment` row; invoice status updates to `paid` or `partially_paid`.
- FR-11.4 Business owner receives an email when an invoice is paid online.
- FR-12.1 Manual payment: amount (≤ amount due), date, method, reference, note. Partial payments allowed. Payments can be deleted (with event log) if recorded by mistake.

### F13 Dashboard
- FR-13.1 KPI cards: Outstanding (sent+viewed+partial, not overdue), Overdue, Paid this month, Average days to pay (last 90 days). Amounts shown in business default currency; other currencies listed separately (no FX conversion in MVP).
- FR-13.2 Revenue chart: payments received per month, last 6 months, Sienna line stroke, no gridlines.
- FR-13.3 Recent invoices (5) and Top clients by outstanding (5).
- FR-13.4 Empty state guides the user to create their first invoice.

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | LCP < 2.5 s (p75, 4G), INP < 200 ms, public invoice page TTFB < 500 ms |
| Availability | 99.5% monthly (Vercel + Supabase managed) |
| Security | Row Level Security on every table; webhook signature verification; no secrets client-side; OWASP Top 10 reviewed |
| Privacy | Comply with Indonesia's PDP Law (UU 27/2022): data export & account deletion on request |
| Accessibility | WCAG 2.2 AA for app screens; keyboard navigable; visible focus ring |
| Localization | EN and ID copy for all UI and emails; `id-ID` / `en-US` number & date formats |
| Browser support | Last 2 versions of Chrome, Safari, Edge, Firefox; iOS Safari 16+; Android Chrome |
| Responsiveness | 360 px → 1440 px+; editor usable on mobile |

## 8. Success metrics

| Metric | Target (90 days after launch) |
|---|---|
| Activation: % of sign-ups who send ≥ 1 invoice within 24 h | ≥ 40% |
| Median time from sign-up to first invoice sent | ≤ 3 min |
| % of sent invoices paid online (IDR) | ≥ 30% |
| Median days-to-pay for invoices paid online | ≤ 7 days |
| Week-4 retention (created an invoice in week 4) | ≥ 25% |
| Public page → PDF/pay conversion | ≥ 60% of viewers download or pay |

## 9. Release criteria (MVP "done")
- All P0 features implemented and passing acceptance tests in [Implementation Plan](./06-Implementation-Plan.md).
- End-to-end test: sign up → onboarding → create client → create invoice → send → open public link → pay in Xendit test mode → invoice marked paid → dashboard updated.
- Lighthouse ≥ 90 on Performance, Accessibility, Best Practices for landing and public invoice pages.
- EN/ID translations complete; no hard-coded strings.
- Visual QA against [Design Brief](./04-Design-Brief.md) passed.

## 10. Assumptions, risks & open questions

| Type | Item | Mitigation / decision |
|---|---|---|
| Assumption | Users have one business each in MVP | Schema is business-scoped so teams can be added later |
| Assumption | No FX conversion in MVP | Dashboard groups totals by currency |
| Risk | Payment-provider onboarding (KYC) for each user's own account is heavy | MVP uses **platform-level** Xendit/Stripe accounts with xenPlatform/Connect as v2; MVP may launch in "payments beta" per business |
| Risk | Licensed fonts (Signifier, Söhne) are paid | Use substitutes Source Serif 4 + Inter (see Design Brief) |
| Risk | Email deliverability | Verified sending domain (SPF, DKIM, DMARC) via Resend |
| Open | Pricing model (free tier limits vs. % fee on online payments) | Decide before public launch; MVP is free beta |
