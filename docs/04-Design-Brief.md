# Tagihin — Design Brief

> **Serif invoicing on warm paper.** Tagihin applies the *Steep* style reference to an invoicing product: editorial serif headlines, a near-monochrome white canvas, pill controls, soft 24px cards, and a single warm peach accent.

![Design brief](./04-Design-Brief.png)

| Field | Value |
|---|---|
| Version | 1.0 |
| Date | 24 December 2026 |
| Source of truth | [STEEP DESIGN.md](../STEEP%20DESIGN.md) |
| Related | [PRD](./01-PRD.md) · [App Flow](./03-App-Flow.md) · [TRD](./02-TRD.md) |

---

## 1. Brand

| Attribute | Direction |
|---|---|
| Name | **Tagihin** — always capital T, never all-caps |
| Tagline | EN: *"Invoices, written like letters."* · ID: *"Tagih tanpa canggung."* |
| Personality | Calm, confident, editorial, polite. A well-made letter, not a spreadsheet. |
| Voice | Short sentences. Warm but professional. No exclamation marks in UI. Money is stated plainly. |
| Reminder tone | Gentle and neutral: "A friendly reminder that invoice INV-2026-0042 was due on 12 Dec." |
| Logo | Wordmark "Tagihin" set in the display serif, weight 400, with the final "n" in italic; Ink Black on white. Favicon: italic serif "t" in a 9999px-radius Ink Black circle. |

### Copy examples
| Context | EN | ID |
|---|---|---|
| Hero H1 | Get paid like you *mean* it. | Ditagih dengan *anggun*. |
| Hero sub | Beautiful invoices, local payments, and a calm view of what you're owed. | Invoice yang rapi, pembayaran lokal, dan gambaran tenang atas piutangmu. |
| Empty dashboard | Your first invoice is three minutes away. | Invoice pertamamu hanya tiga menit lagi. |
| Paid state | Paid in full. Thank you. | Lunas. Terima kasih. |

## 2. Design principles
1. **Editorial over dashboard.** Large serif headlines and generous whitespace; data appears as floating artifacts, not dense panels.
2. **Monochrome by default, peach by exception.** 97% achromatic. Peach (#fbe1d1) + Sienna (#5d2a1a) only for one emphasis per screen (e.g. Overdue, Amount due callout, testimonial).
3. **Quiet controls.** Pill buttons, hairline borders, no heavy shadows. Only floating artifacts, popovers and dialogs earn elevation.
4. **The invoice is the hero.** The document preview is treated like a printed page on paper — Elevated White with the artifact shadow.
5. **Typography carries hierarchy.** Use half-step Inter weights (430/450/480) before reaching 500. Never bold the serif.

## 3. Design tokens (from Steep)

### 3.1 Color
| Token | Hex | Tagihin usage |
|---|---|---|
| `--color-ink-black` | `#17191c` | Text, filled pill buttons, Paid badge fill, logo |
| `--color-paper-white` | `#ffffff` | Canvas, document page, artifact cards |
| `--color-mist-gray` | `#f2f2f3` | Neutral cards, input fills, table header row, skeletons |
| `--color-fog-white` | `#fafafb` | Alternating marketing sections, table row hover |
| `--color-slate-gray` | `#777b86` | Muted text, helper text, links (≥ 15px) |
| `--color-ash-gray` | `#979799` | Category labels, Draft badge text, table column labels |
| `--color-smoke-gray` | `#a3a6af` | Placeholders, disabled text, Void |
| `--color-blush-peach` | `#fbe1d1` | Overdue badge, amount-due callout, empty-state card, testimonial |
| `--color-sienna-brown` | `#5d2a1a` | Text on peach, chart line strokes |
| `--color-hairline` | `#ececec` | Input borders, table dividers, top-bar bottom border on scroll |

> [!NOTE]
> **Accessibility addition:** `#777b86` on white is ≈ 4.2:1. For helper text **below 15px** use `--color-slate-gray-aa: #6b6f7a` (≈ 5.0:1). Never use Smoke Gray for essential information.

**Functional status colors are not introduced.** Errors use Ink Black text with a Sienna left rule on a Peach wash; success uses Ink Black with a ✓ glyph. This preserves the "no blue/green/purple" rule.

### 3.2 Typography
| Role | Font (substitute) | Size / line-height / tracking | Weight |
|---|---|---|---|
| Display (marketing hero) | Source Serif 4 (for Signifier) | 90 / 1.3 / -2.25px (mobile 48) | 400, one phrase italic |
| Heading-lg (section, public "Paid") | Source Serif 4 | 64 / 1.3 / -0.96px (mobile 40) | 400 |
| Heading (app page titles, invoice title) | Source Serif 4 | 44 / 1.3 / -0.66px (mobile 32) | 400 |
| Heading-sm (card titles, amounts) | Inter (for Söhne) | 26 / 1.18 / -0.23px | 450 |
| Subheading | Inter | 22 / 1.5 | 430 |
| Body-lg | Inter | 20 / 1.35 | 400 |
| Body | Inter | 17 / 1.35 | 400 |
| UI / buttons / nav | Inter | 16 / 1.0–1.5 | 400 |
| Caption | Inter | 15 / 1.5 | 400 |
| Meta / labels | Inter | 14 / 1.4 | 400 |
| Numbers | Inter with `font-variant-numeric: tabular-nums` | — | 450 (totals 480–500) |

### 3.3 Spacing, radius, elevation
- **Spacing:** 4px base — 4, 8, 12, 16, 20, 24, 28, 32, 40, 64, 80, 96, 124, 128, 160. Section gap 80px; card padding 20px (24–40 for larger cards); element gap 8px.
- **Radius:** buttons/badges 9999px · cards 24px · elevated cards & document preview 20px · inputs & small cards 16px · images/logos 12px. Nothing below 12px.
- **Elevation:**
  - Floating artifact / document: `0 0 0 1px rgba(4,23,43,.05), 0 20px 25px -5px rgba(0,0,0,.1), 0 8px 10px -6px rgba(0,0,0,.1)`
  - Dialog: `0 0 0 1px rgba(0,0,0,.05), 0 8px 40px rgba(0,0,0,.1)`
  - Popover / dropdown / toast: `0 0 0 1px rgba(0,0,0,.05), 0 4px 24px rgba(0,0,0,.08)`
- **Layout:** max-width 1200px centered; 24px gutters on mobile, 40px on desktop; 12-column grid with 24px gaps.

## 4. Components

| Component | Spec |
|---|---|
| **Pill Button — Filled** | `#17191c` bg, white text, radius 9999, height 44 (sm 36), padding 0 20, Inter 16/400. Hover: bg `#2a2d31`. Focus: 2px offset ring `#17191c`. Disabled: bg `#a3a6af`. |
| **Pill Button — Ghost** | Transparent, 1px `#17191c` border, Ink text. Hover: bg `#f2f2f3`. Always paired with a filled pill on the same row for primary/secondary actions. |
| **Text link →** | Ink 16/400, arrow glyph in label, underline on hover only. |
| **Icon button** | 40px circle, transparent, hover Mist. Lucide icons 20px, 1.5 stroke. |
| **Input** | White bg, 1px `#ececec`, radius 16, padding 14 16, Inter 16; placeholder Smoke. Focus: border Ink + 3px ring `rgba(23,25,28,.08)`. Error: border Sienna, helper in Sienna on peach wash strip. Label above in 14/450 Ink. |
| **Select / Combobox** | Same as input; popover with dropdown elevation, radius 16, options 40px tall, active option Mist bg. |
| **Neutral Card** | `#f2f2f3`, radius 24, no border/shadow, padding 20–32. Settings sections, onboarding, list containers on mobile. |
| **Accent Peach Card** | `#fbe1d1` bg, Sienna text, radius 24, padding 32–40. **Max one per screen.** |
| **Floating Artifact** | White, radius 20, artifact shadow, padding 16 20 12 12. Landing hero fragments, KPI cards, invoice document preview. |
| **Stat Card (KPI)** | Floating artifact; label 14/400 Ash; value 26/480 Ink tabular; delta 14 Slate ("↑ 12% vs last month"); optional sparkline in Sienna 1.5px stroke, no axes. |
| **Status Badge** | Pill, height 26, padding 0 10, Inter 13/450: **Draft** Ash text + dashed 1px Ash border · **Sent** Ink text + 1px Ink border · **Viewed** Ink text on Mist · **Partially paid** Ink text on Mist + half-filled ◐ glyph · **Paid** white on Ink · **Overdue** Sienna on Peach · **Void** Smoke text, line-through. |
| **Data Table** | No outer border; header row 14/400 Ash uppercase-free labels; rows 56px with hairline dividers; amount column right-aligned tabular; row hover Fog; whole row clickable. On mobile becomes stacked cards. |
| **Tabs (status filter)** | Pill segmented control on Mist track; active segment white with popover shadow. |
| **Avatar bubble** | 40px circle, initials Inter 500; tints limited to Mist / Peach; optional cursor-pointer motif on marketing artifacts only. |
| **Category tag** | 14/400 Ash, no background. |
| **Toast** | Bottom-center, white, popover elevation, radius 16, Ink text, optional text link action. |
| **Dialog** | White, radius 24, dialog elevation, padding 32, serif title 26–44px, actions right: ghost + filled pills. Backdrop `rgba(23,25,28,.24)`. |
| **Skeleton** | Mist blocks with subtle shimmer to Fog, radius matching target element. |
| **Composer (quick create)** | Steep AI composer reinterpreted: "Bill Acme Rp 5.000.000 for brand design, due in 14 days…" with @ (client) and ⓘ icons left and 40px Ink circular send button right. Marketing hero artifact; P2 feature in app. |

## 5. Screen direction

### 5.1 Landing page
- Transparent nav; hero centered: display serif headline *"Get paid like you **mean** it."* with "mean" italic; Slate subhead; filled "Start invoicing — free" + ghost "See a sample invoice".
- Four floating artifacts around the hero at varied offsets (desktop only; stacked carousel on mobile):
  1. **Top-left — Invoice table:** 5 rows (Client, Number, Amount, Status badges).
  2. **Right — "Paid" stat card:** "Rp 48,2 jt received this month ↑ 18%" with Sienna sparkline and avatar bubble "AF" with cursor.
  3. **Bottom-left — Revenue chart:** Aug–Dec Sienna line, no grid.
  4. **Bottom-center — Quick-create composer:** placeholder "Bill a client…", Ink send button.
- Sections (alternating White / Fog, 80px gaps): Features 3-column Neutral Cards (Beautiful invoices · Local payments · Calm dashboard) → 2-column "Pay with QRIS, VA, e-wallet" text + public invoice artifact → **Peach testimonial card** (only peach on page) → Pricing teaser → Final CTA with serif 64px → Footer in Slate.

### 5.2 App shell
- White canvas, transparent top bar (hairline bottom border appears on scroll). Page title in serif 44px with optional italic word ("Your *invoices*"). Content max-width 1200px.

### 5.3 Dashboard
- Greeting serif 44px: "Good morning, *Raka*." + date in Slate.
- Row of 4 KPI stat cards (Floating Artifact). Overdue KPI value text Ink; its badge Peach (this is the screen's one peach use unless empty state).
- 2-column: Revenue chart card (8 cols) · Top clients list (4 cols) in Neutral Card. Recent invoices table below.

### 5.4 Invoice editor
- 2-column on desktop: **Form (5 cols)** in Neutral Cards — Client, Details (number, dates, currency), Line items (rows with drag handle, description, qty, price, amount, remove), Adjustments (discount, taxes), Notes & terms. **Preview (7 cols)** sticky on the right — the invoice document as an Elevated White page, scaled to fit.
- Sticky action bar (bottom on mobile, top-right on desktop): ghost "Save draft", filled "Send invoice".
- Totals panel right-aligned, tabular numbers; **Total due** in 26/480.

### 5.5 Invoice document (web view + PDF)
- A4 page, white, 48px margins.
- Header: business logo (12px radius) + name left; "Invoice" in serif 44px right with number below in 14 Ash.
- Meta grid (Billed to · Issue date · Due date · Currency) in 14px labels Ash / 16px values Ink.
- Items table: hairline rules, right-aligned amounts, tabular nums.
- Totals block right; **Amount due** inside a Peach callout (radius 16) with Sienna text — the single accent.
- Footer: bank transfer details, notes, terms in 14 Slate; "Pay online at tagihin.id/i/…" link.
- Status stamp for Paid (Ink outlined serif "Paid" rotated −6°) or Void (Smoke).

### 5.6 Public invoice page
- Fog White page background; the document centered as a floating artifact (max 840px).
- Right rail (desktop) / bottom sheet (mobile): amount due in serif 64px, due date, filled "Pay now" + ghost "Download PDF", payment method logos in grayscale (QRIS, BCA, Mandiri, OVO, DANA, Visa, Mastercard).

## 6. Data visualization
- Lines: Sienna `#5d2a1a`, 1.5–2px stroke, rounded caps; area fill optional `rgba(251,225,209,.5)`.
- No gridlines, no axis lines; month labels 14 Ash under the chart; values on hover in a popover tooltip.
- Radial progress (e.g. "62% collected"): Mist track, Sienna arc.

## 7. Motion
- Duration 150–250 ms, easing `cubic-bezier(.2,.8,.2,1)`.
- Floating artifacts: on landing, fade + 8px rise, staggered 60 ms; subtle 6s idle float (2px) — disabled under `prefers-reduced-motion`.
- Dialogs scale from 0.98 + fade. Toasts slide up 8px.
- Status badge change: cross-fade 200 ms.

## 8. Responsive
| Breakpoint | Behavior |
|---|---|
| < 640 | Display 48px, heading-lg 40px, heading 32px; single column; tables → cards; bottom tab bar; editor preview via "Preview" toggle |
| 640–1023 | Two-column where useful; artifacts reduced to 2 in hero |
| ≥ 1024 | Full layout, 4 hero artifacts, side-by-side editor |

## 9. Accessibility
- Contrast AA for all text (see note in §3.1); focus visible ring 2px Ink with 2px white offset.
- Status is never color-only — badges always contain text (and glyphs where useful).
- All dialogs trap focus, close on Esc, return focus to trigger.
- Hit targets ≥ 44px on touch.
- `lang` attribute switches with locale; amounts read with currency name via `aria-label` where symbols are ambiguous.

## 10. Do / Don't (Tagihin-specific)
| Do | Don't |
|---|---|
| Use serif 400 for every page title and big number on public pages | Bold or semibold the serif |
| Use exactly one peach element per screen | Use peach as a page or section background |
| Pair filled + ghost pills for primary/secondary actions | Use square or 8px-radius buttons |
| Keep shadows only on artifacts, dialogs, popovers | Add shadows to Neutral or Peach cards |
| Express status with text + shape + monochrome | Introduce green/red/blue status colors |
| Let the invoice preview float like paper | Wrap the document in a dense dashboard chrome |
