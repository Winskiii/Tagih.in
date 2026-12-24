# Tagihin — App Flow Document

![App flow](./03-App-Flow.png)

| Field | Value |
|---|---|
| Product | **Tagihin™ — Built by Winston Juliand** |
| Version | 1.1 |
| Date | 24 December 2026 |
| Deployment | [`tagihin-wjs.vercel.app`](https://tagihin-wjs.vercel.app) + Supabase `tagihin-prod` |
| Related | [PRD](./01-PRD.md) · [TRD](./02-TRD.md) · [Design Brief](./04-Design-Brief.md) · [Backend Schema](./05-Backend-Schema.md) |

---

## 1. Sitemap

```mermaid
flowchart TD
  L["/ Landing"] --> PR["/pricing"]
  L --> PV["/privacy (UU PDP)"]
  L --> TM["/terms (Xendit KYC)"]
  L --> LG["/login"]
  LG --> CB["/auth/callback"]
  CB -->|new user| OB["/onboarding (3 steps)"]
  CB -->|returning or Demo Mode| DB["/app/dashboard"]
  OB --> DB
  DB --> INV["/app/invoices (Month filter + Export CSV)"]
  DB --> CL["/app/clients"]
  DB --> ST["/app/settings"]
  INV --> NEW["/app/invoices/new"]
  INV --> DET["/app/invoices/:id (Email + WhatsApp wa.me)"]
  DET --> ED["/app/invoices/:id/edit"]
  CL --> CLD["/app/clients/:id"]
  ST --> S1["profile"]
  ST --> S2["invoices (defaults, numbering)"]
  ST --> S3["payments (bank accounts, providers)"]
  ST --> S4["taxes"]
  ST --> S5["account (language, JSON export, DELETE modal)"]
  PUB["/i/:token Public invoice"] --> PAY["Xendit / Stripe / Demo checkout"]
  PAY --> TY["/i/:token/thanks"]
```

All app and legal routes are available in both English (`/en/...` or default `/...`) and Bahasa Indonesia (`/id/...`). A floating circular **Editorial Dark Mode** toggle (`ThemeToggle.tsx`, bottom-right Sun/Moon button) is accessible on every screen.

## 2. Navigation model

| Area | Navigation |
|---|---|
| Marketing | Transparent top bar: upright `Tagihin` wordmark (left) · Product, Pricing, Customers, Resources (center) · "Sign in →" text link + "Get started" filled pill (right). Footer links `/privacy` and `/terms`. |
| App (desktop ≥ 1024px) | Transparent top bar: upright `Tagihin` wordmark · Dashboard, Invoices, Clients, Settings · "New invoice" filled pill · avatar menu (`WJ`). No sidebar — keeps the editorial, airy feel. |
| App (mobile) | Top bar with wordmark + "New" pill; bottom tab bar (Dashboard, Invoices, Clients, Settings) on Paper White (or Charcoal `#111214` in Dark Mode) with hairline top border. |
| Public invoice | Minimal header with business logo/name; upright `Tagihin` wordmark in footer only. |
| Global theme control | Floating circular bottom-right Sun/Moon button (`ThemeToggle.tsx`) switching seamlessly between Light Paper and Editorial Dark Mode. |

## 3. Core user flows

### Flow A — Sign up & onboarding (goal: < 90 s)
```mermaid
flowchart LR
  A1["Landing: Get started"] --> A2["Login: email or Google"]
  A2 --> A3{"Magic link / OAuth / Demo Mode"}
  A3 --> A4["Auth callback"]
  A4 --> A5{"Has business?"}
  A5 -- no --> A6["Step 1: Business name, logo, address, NPWP"]
  A6 --> A7["Step 2: Currency, terms, prefix, language"]
  A7 --> A8["Step 3: Bank account(s), enable online payments"]
  A8 --> A9["Dashboard empty state: Create your first invoice"]
  A5 -- yes --> A10["Dashboard"]
```
| Step | Screen | Required | Validation / notes |
|---|---|---|---|
| 1 | Business | Business name | Logo ≤ 2 MB; NPWP 15/16 digits optional |
| 2 | Invoice defaults | — (prefilled IDR, 14 days, `INV`, EN) | Prefix A–Z/0–9/-, ≤ 10 chars |
| 3 | Payment details | — | Skippable; bank account appears on every invoice |

### Flow B — Create & send an invoice (goal: < 3 min)
```mermaid
flowchart LR
  B1["New invoice"] --> B2["Select client or + New client (inline dialog)"]
  B2 --> B3["Dates and currency prefilled"]
  B3 --> B4["Add line items"]
  B4 --> B5["Discount, taxes, notes"]
  B5 --> B6["Live preview updates"]
  B6 --> B7{"Action"}
  B7 -- Save draft --> B8["Invoice detail: Draft"]
  B7 -- Send email --> B9["Send dialog: to, cc, subject, message, attach PDF"]
  B9 --> B10["Email sent: status Sent, toast with Copy link"]
  B7 -- Share WhatsApp --> B12["wa.me prefilled EN/ID message via lib/whatsapp.ts"]
  B7 -- Copy link --> B11["Mark as sent + link copied"]
```
- Autosave: draft saved 3 s after last change; header shows "Saved · 09:41".
- Leaving with unsaved changes → confirm dialog.
- If client has no email, Email "Send" shows helper "Add an email to send", while WhatsApp sharing (`wa.me`) and Copy link remain available.

### Flow C — Client views & pays (payer)
```mermaid
flowchart LR
  C1["Email or WhatsApp: View invoice"] --> C2["/i/:token"]
  C2 --> C3["Record viewed (first non-owner visit)"]
  C2 --> C4["Download PDF (Upstash rate-limited)"]
  C2 --> C5{"Pay now (Upstash rate-limited)"}
  C5 -- IDR --> C6["Xendit hosted page: QRIS, VA, e-wallet, card"]
  C5 -- USD/SGD/EUR/AUD --> C7["Stripe Checkout"]
  C6 --> C8["Redirect /i/:token/thanks (pending until webhook)"]
  C7 --> C8
  C6 -. webhook .-> C9["Payment recorded, status Paid"]
  C7 -. webhook .-> C9
  C9 --> C10["Owner email: Invoice paid · Payer receipt"]
```
- If the invoice is `paid`: page shows a large "Paid" state with date, no pay button.
- If `void`: page shows "This invoice is no longer valid", no pay button, PDF still downloadable with VOID watermark.
- If online payments disabled for the business: page shows bank transfer details only.
- Thanks page polls `/api/public/:token/status` every 3 s for up to 60 s, then shows "We'll email you a receipt once confirmed".

### Flow D — Record a manual payment
```mermaid
flowchart LR
  D1["Invoice detail"] --> D2["Record payment"]
  D2 --> D3["Dialog: amount (default = amount due), date, method, reference, note"]
  D3 --> D4{"Amount = due?"}
  D4 -- yes --> D5["Status Paid"]
  D4 -- no, less --> D6["Status Partially paid"]
```
Validation: `0 < amount ≤ amount_due`; date ≤ today.

### Flow E — Reminder for an overdue invoice (Email & WhatsApp)
Dashboard "Overdue" KPI → filtered invoice list → invoice detail → **"Send reminder"** (Email dialog with polite EN/ID copy) OR **"WhatsApp reminder"** (`wa.me` deep link built by `lib/whatsapp.ts` with normalized Indonesian phone number and polite overdue wording) → event `reminder_sent` logged; button shows "Last reminded 2 days ago".

### Flow F — Void an invoice
Invoice detail → overflow menu "Void invoice" → confirm dialog with reason (required) → status `void`, public page updated, pay links expired.

### Flow G — Duplicate invoice
Invoice detail → "Duplicate" → new draft with same client, items, taxes; new number, today's dates.

### Flow H — Monthly Tax-Ready CSV Export (v1.1)
Invoices list → choose **Month filter** (e.g. `2026-12` or All) → click **Export CSV** → `GET /api/invoices/export?month=2026-12` streams a UTF-8 BOM, formula-injection-safe CSV (`lib/csv.ts`) with separate additive **PPN** and withholding **PPh** columns for bookkeeping and tax filing.

### Flow I — UU PDP Data Portability & Account Deletion (v1.1)
Settings → **Account** tab:
- **Export my data (JSON):** calls `GET /api/account/export` and downloads a complete structured JSON bundle (profile, business, bank accounts, tax rates, clients, invoices, payments, events, email logs).
- **Delete account:** opens a confirmation modal requiring the user to type `DELETE`, then calls `POST /api/account/delete` to cascade-delete all tenant records and sign out.

## 4. Screen inventory & states

| # | Screen | Key content | Empty state | Loading | Error |
|---|---|---|---|---|---|
| 1 | Landing | Upright serif hero ("Get paid like you mean it."), pill pair, 4 floating artifacts (Winston Studio invoice table, "Paid" stat card with `WJ` avatar, revenue chart, quick-create composer), features, peach testimonial, pricing teaser, footer with `/privacy` & `/terms` | — | — | — |
| 2 | Login | Serif "Welcome back", email input, Google button, Demo Mode notice if unconfigured | — | Button spinner | Inline "Link expired, send again" |
| 3 | Onboarding | Stepper (1/3), single-column form in Neutral Card | — | — | Field-level |
| 4 | Dashboard | Serif greeting "Good morning, Winston.", 4 KPI stat cards, revenue chart, recent invoices, top clients | Peach card: "Your first invoice is three minutes away" + filled pill | Skeleton cards (Mist shimmer) | Retry card |
| 5 | Invoices list | Serif H1 "Invoices", status tabs (All, Draft, Sent, Overdue, Paid), **Month filter**, **Export CSV** pill, search, table | Illustration-free: serif line + "New invoice" pill | Skeleton rows | Retry |
| 6 | Invoice editor | Left: form (client, dates, items, totals). Right: live document preview on Elevated surface | — | — | Inline + toast |
| 7 | Invoice detail | Header (number, status badge, amount due), actions (Send, **WhatsApp share**, Record payment, Download PDF, Copy link, ⋯), document preview, activity timeline, payments list | — | Skeleton | 404 page |
| 8 | Clients list | Table: name, email, phone, outstanding, invoices count | "Add your first client" | Skeleton | Retry |
| 9 | Client detail | Contact card, totals (billed/paid/outstanding), invoices table | No invoices: "Create invoice for {name}" | Skeleton | 404 |
| 10 | Settings (5 tabs) | Profile, Invoices, Payments, Taxes, Account (EN/ID language, **Export JSON**, **Delete account** modal) | — | — | Field-level |
| 11 | Public invoice | Business header, invoice document, amount due card, Pay now pill + Download PDF ghost pill, bank details | — | Server-rendered | Invalid token → 404 "This link doesn't exist" |
| 12 | Thanks | Serif "Terima kasih." / "Thank you.", status | — | Polling | — |
| 13 | Privacy (`/privacy`) | Bilingual EN/ID UU PDP (UU 27/2022) Privacy Policy | — | — | — |
| 14 | Terms (`/terms`) | Bilingual EN/ID Terms of Service & Xendit KYC merchant terms | — | — | — |
| 15 | 404 / 500 | Serif message, text link "Back to dashboard →" | — | — | — |

## 5. Dialogs & overlays
| Dialog | Trigger | Fields / content |
|---|---|---|
| New client | Editor client picker, Clients list | Name, email, company, phone, currency |
| Send invoice | Editor / detail | To, CC, subject, message, attach PDF toggle, **Share via WhatsApp (`wa.me`)** button |
| Send reminder | Detail | Same as send; polite reminder template + WhatsApp reminder shortcut |
| Record payment | Detail | Amount, date, method, reference, note |
| Void invoice | Detail ⋯ | Reason (required) |
| Regenerate link | Detail ⋯ | Confirmation |
| Delete payment | Payments list | Confirmation |
| Delete account | Settings → Account | UU PDP cascading deletion warning; requires typing `DELETE` to enable submit |
| Unsaved changes | Navigation away | Stay / Leave |

All dialogs: Modal/Overlay elevation, 24px radius, filled + ghost pill pair right-aligned.

## 6. Notifications
| Event | In-app | Email / Messaging |
|---|---|---|
| Invoice sent | Toast "Sent to budi@acme.co · Copy link" | Client (Email and/or WhatsApp `wa.me`) |
| Invoice viewed | Activity timeline entry; badge "Viewed" | — |
| Payment received (online) | Toast on next visit; timeline | Owner + payer receipt |
| Payment recorded (manual) | Toast | — |
| Became overdue | Badge "Overdue" (peach) | Manual Email or WhatsApp reminder |
| CSV / JSON exported | Browser file download + toast | — |

## 7. Edge cases
- Client currency differs from business default → invoice currency follows client; dashboard groups by currency.
- Editing a sent invoice that has an active payment link → link expired and regenerated on next "Pay now" with new amount.
- Webhook arrives before redirect → thanks page shows Paid immediately.
- Duplicate webhook → ignored via `payment_events` uniqueness.
- Public rate limit exceeded (Upstash Redis) → returns `429 Too Many Requests` with `Retry-After` header.
- Payment amount > amount due (overpayment via provider) → record full payment, flag `overpaid` in event metadata, show notice to owner.
- Business deletes logo → invoices keep a snapshot reference; fallback to business name wordmark.
- Owner opens their own public link while signed in → does **not** set "viewed".
- Unconfigured local environment → seamlessly falls back to persistent Demo Mode (`lib/demo-store.ts`) with Winston Studio sample data.
