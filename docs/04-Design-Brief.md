# Tagihin — Design Brief

> **Serif invoicing on warm paper — and editorial charcoal.** Tagihin applies the *Steep* style reference to an invoicing product: clean upright editorial serif headlines, a near-monochrome Light Paper and Editorial Dark Mode palette, pill controls, soft 24px cards, and a single warm peach accent.

![Design brief](./04-Design-Brief.png)

| Field | Value |
|---|---|
| Product | **Tagihin™ — Built by Winston Juliand** |
| Version | 1.1 |
| Date | 24 December 2026 |
| Source of truth | [STEEP DESIGN.md](../STEEP%20DESIGN.md) |
| Related | [PRD](./01-PRD.md) · [App Flow](./03-App-Flow.md) · [TRD](./02-TRD.md) |

---

## 1. Brand

| Attribute | Direction |
|---|---|
| Name | **Tagihin** — always capital T, never all-caps |
| Attribution | **Tagihin™ — Built by Winston Juliand** (`Winston Studio` · `PT Winston Kreatif Nusantara`) |
| Tagline | EN: *"Invoices, written like letters."* · ID: *"Tagih tanpa canggung."* |
| Personality | Calm, confident, editorial, polite. A well-made letter, not a spreadsheet. |
| Voice | Short sentences. Warm but professional. No exclamation marks in UI. Money is stated plainly. |
| Reminder tone | Gentle and neutral: "A friendly reminder that invoice INV-2026-0042 was due on 12 Dec." |
| Logo | Upright wordmark **"Tagihin"** set in Source Serif 4, weight 400 — **no italic "n"** and no forced italic flourishes. Ink Black (`#17191c`) on white; inverted to `#f4f4f6` in Editorial Dark Mode. Favicon / `LogoMark`: upright serif "t" in a 9999px-radius Ink Black circle. |

### Copy examples
| Context | EN | ID |
|---|---|---|
| Hero H1 | Get paid like you mean it. | Ditagih dengan anggun. |
| Hero sub | Beautiful invoices, local payments, and a calm view of what you're owed. | Invoice yang rapi, pembayaran lokal, dan gambaran tenang atas piutangmu. |
| Empty dashboard | Your first invoice is three minutes away. | Invoice pertamamu hanya tiga menit lagi. |
| Paid state | Paid in full. Thank you. | Lunas. Terima kasih. |

## 2. Design principles
1. **Editorial over dashboard.** Large upright weight-400 serif headlines and generous whitespace — zero forced single-word italic gimmicks; data appears as floating artifacts, not dense panels.
2. **Monochrome by default, peach by exception.** 97% achromatic in both Light Paper and Editorial Dark Mode. Warm Peach + Sienna is rationed to one emphasis per screen (e.g., Overdue, Amount due callout, testimonial).
3. **Quiet controls.** Pill buttons, hairline borders, no heavy shadows. Only floating artifacts, popovers, dialogs, and the floating theme toggle earn elevation.
4. **The invoice is the hero.** The document preview is treated like a printed page on paper — Elevated White (or `#181a1f` elevated artifact in Dark Mode) with the artifact shadow.
5. **Typography carries hierarchy.** Use half-step Inter weights (430/450/480) before reaching 500. Never bold the serif.

## 3. Design tokens

### 3.1 Light Paper palette (default)
| Token | Hex | Tagihin usage |
|---|---|---|
| `--color-ink-black` | `#17191c` | Text, filled pill buttons, Paid badge fill, upright wordmark |
| `--color-paper-white` | `#ffffff` | Canvas, document page, artifact cards |
| `--color-mist-gray` | `#f2f2f3` | Neutral cards, input fills, table header row, skeletons |
| `--color-fog-white` | `#fafafb` | Alternating marketing sections, table row hover |
| `--color-slate-gray` | `#777b86` | Muted text, helper text, links (≥ 15px) |
| `--color-slate-gray-aa` | `#6b6f7a` | Helper text below 15px (≈ 5.0:1 WCAG AA contrast) |
| `--color-ash-gray` | `#979799` | Category labels, Draft badge text, table column labels |
| `--color-smoke-gray` | `#a3a6af` | Placeholders, disabled text, Void |
| `--color-blush-peach` | `#fbe1d1` | Overdue badge, amount-due callout, empty-state card, testimonial |
| `--color-sienna-brown` | `#5d2a1a` | Text on peach, chart line strokes |
| `--color-hairline` | `#ececec` | Input borders, table dividers, top-bar bottom border on scroll |

### 3.2 Editorial Dark Mode (`html.dark` + `ThemeToggle.tsx`)
Tagihin v1.1 ships a full **Editorial Dark Mode** that preserves the exact 97% achromatic Steep discipline on warm charcoal surfaces:

| Role | Token / Selector | Hex | Usage |
|---|---|---|---|
| Canvas | `--color-paper-white` | `#111214` | Primary page background |
| Elevated Artifact | `.bg-white[shadow]` | `#181a1f` | Floating cards, invoice document preview, dialogs, popovers |
| Fog Surface | `--color-fog-white` | `#15171b` | Alternating marketing bands, row hover |
| Neutral Mist | `--color-mist-gray` | `#1d1f24` | Neutral cards, settings blocks, skeletons |
| Primary Ink | `--color-ink-black` | `#f4f4f6` | Headlines, body text, filled pill fill (with `#111214` label) |
| Muted Text | `--color-slate-gray` / `-aa` | `#a1a5b0` / `#a6aab5` | Subheads, helper copy, metadata links |
| Labels / Disabled | `--color-ash-gray` / `--color-smoke-gray` | `#848894` / `#6f737f` | Table headers, placeholders, Void |
| Hairline Border | `--color-hairline` | `#2a2d35` | Input borders, dividers, card outlines |
| Warm Peach Accent | `--color-blush-peach` / `--color-sienna-brown` | `#38231a` bg · `#f6cdb4` text | Overdue badge, Amount Due callout, Peach card; chart stroke `#f0b896` |

- **Floating Theme Toggle (`components/ui/ThemeToggle.tsx`):** A circular 48px (`h-12 w-12`) bottom-right floating Sun/Moon button (`fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-50`), persisted in `localStorage` (`tagihin-theme`) and applied via the `dark` class on `<html>`. Uses inverted high-contrast chrome (`#17191c` bg / `#ffffff` icon in Light Mode; `#f4f4f6` bg / `#111214` icon in Dark Mode).

**Functional status colors are never introduced.** In both Light and Dark Mode, errors use primary ink with a Sienna/Peach accent rule on a Peach wash; success uses primary ink with a ✓ glyph. This preserves the "no blue/green/purple" rule.

### 3.3 Typography
| Role | Font (substitute) | Size / line-height / tracking | Weight & Style |
|---|---|---|---|
| Display (marketing hero) | Source Serif 4 (for Signifier) | 90 / 1.12 / -2.25px (mobile 40–48) | **400, upright** (no forced italic gimmick) |
| Heading-lg (section, public "Paid") | Source Serif 4 | 64 / 1.15 / -0.96px (mobile 40) | **400, upright** |
| Heading (app page titles, invoice title) | Source Serif 4 | 44 / 1.2 / -0.66px (mobile 32) | **400, upright** |
| Heading-sm (card titles, amounts) | Inter (for Söhne) | 26 / 1.18 / -0.23px | 450 |
| Subheading | Inter | 22 / 1.5 | 430 |
| Body-lg | Inter | 20 / 1.35 | 400 |
| Body | Inter | 17 / 1.35 | 400 |
| UI / buttons / nav | Inter | 16 / 1.0–1.5 | 400 |
| Caption | Inter | 15 / 1.5 | 400 |
| Meta / labels | Inter | 14 / 1.4 | 400 |
| Numbers | Inter with `font-variant-numeric: tabular-nums` | — | 450 (totals 480–500) |

### 3.4 Spacing, radius, elevation
- **Spacing:** 4px base — 4, 8, 12, 16, 20, 24, 28, 32, 40, 64, 80, 96, 124, 128, 160. Section gap 80px; card padding 20px (24–40 for larger cards); element gap 8px.
- **Radius:** buttons/badges 9999px · cards 24px · elevated cards & document preview 20px · inputs & small cards 16px · images/logos 12px. Nothing below 12px.
- **Elevation (Light):**
  - Floating artifact / document: `0 0 0 1px rgba(4,23,43,.05), 0 20px 25px -5px rgba(0,0,0,.1), 0 8px 10px -6px rgba(0,0,0,.1)`
  - Dialog: `0 0 0 1px rgba(0,0,0,.05), 0 8px 40px rgba(0,0,0,.1)`
  - Popover / dropdown / toast: `0 0 0 1px rgba(0,0,0,.05), 0 4px 24px rgba(0,0,0,.08)`
- **Elevation (Dark):** Crisp `rgba(255,255,255,.08)` 1px rim highlight paired with deeper ambient drop shadows (`rgba(0,0,0,.45–.60)`).
- **Layout:** max-width 1200px centered; 24px gutters on mobile, 40px on desktop; 12-column grid with 24px gaps.

## 4. Components

| Component | Spec |
|---|---|
| **Pill Button — Filled** | `#17191c` bg, white text (Dark: `#f4f4f6` bg, `#111214` text), radius 9999, height 44 (sm 36), padding 0 20, Inter 16/400. |
| **Pill Button — Ghost** | Transparent, 1px ink border, ink text. Hover: Mist bg. Always paired with a filled pill on the same row for primary/secondary actions. |
| **Text link →** | Ink 16/400, arrow glyph in label, underline on hover only. |
| **Icon button** | 40px circle, transparent, hover Mist. Lucide icons 20px, 1.5 stroke. |
| **Floating Theme Toggle** | `ThemeToggle.tsx`: 48px circular button fixed bottom-right (`Sun` in Light Mode, `Moon` in Dark Mode), `hover:scale-105`. |
| **Input** | Paper bg (Dark `#16181d`), 1px hairline border, radius 16, padding 14 16, Inter 16; placeholder Smoke. |
| **Neutral Card** | Mist (`#f2f2f3` / Dark `#1d1f24`), radius 24, no border/shadow, padding 20–32. |
| **Accent Peach Card** | `#fbe1d1` bg + `#5d2a1a` text (Dark: `#38231a` bg + `#f6cdb4` text), radius 24, padding 32–40. **Max one per screen.** |
| **Floating Artifact** | Paper (`#ffffff` / Dark `#181a1f`), radius 20, artifact shadow, padding 16 20 12 12. |
| **Stat Card (KPI)** | Floating artifact; label 14/400 Ash; value 26/480 Ink tabular; delta 14 Slate; optional sparkline in Sienna (`#5d2a1a` / Dark `#f0b896`) 1.5–1.8px stroke, no axes. |
| **Status Badge** | Pill, height 26, padding 0 10, Inter 13/450: **Draft** Ash dashed · **Sent** Ink border · **Viewed** Ink on Mist · **Partially paid** Ink on Mist + ◐ · **Paid** inverted Ink fill · **Overdue** Sienna on Peach (Dark `#f6cdb4` on `#38231a`) · **Void** Smoke, line-through. |
| **Data Table** | No outer border; header 14/400 Ash; rows 56px with hairline dividers; amount right-aligned tabular; row hover Fog. Stacks to cards on mobile. |
| **Dialog** | Elevated surface, radius 24, dialog elevation, padding 32, upright serif title 26–44px, actions right: ghost + filled pills. |

## 5. Screen direction

### 5.1 Landing page
- Transparent nav; hero centered: upright display serif headline *"Get paid like you mean it."* (weight 400, zero forced italic gimmicks); Slate subhead; filled "Start invoicing — free" + ghost "See a sample invoice".
- Four floating artifacts around the hero:
  1. **Top-left — Invoice table:** 5 rows for **Winston Studio** (Client, Number, Amount, Status badges).
  2. **Right — "Paid" stat card:** "Rp 48,2 jt received this month ↑ 18%" with Sienna sparkline and avatar bubble **"WJ"** with cursor.
  3. **Bottom-left — Revenue chart:** Aug–Dec Sienna line, no grid.
  4. **Bottom-center — Quick-create composer:** "Bill PT Acme Rp 14.715.000 for brand identity…", Ink send button.
- Sections (alternating Paper / Fog, 80px gaps): Features 3-column Neutral Cards → 2-column local payments showcase → single **Peach testimonial card** → Pricing teaser → Final CTA → Footer with `/privacy` & `/terms` links and **Tagihin™ — Built by Winston Juliand**.

### 5.2 App shell
- Paper canvas (`#ffffff` / Dark `#111214`), transparent top bar (hairline bottom border on scroll). Upright serif 44px page titles ("Your invoices"). Content max-width 1200px.

### 5.3 Dashboard
- Greeting upright serif 44px: `"Good morning, Winston."` + date in Slate.
- Row of 4 KPI stat cards (Floating Artifact). Overdue KPI badge in Peach (screen's sole peach accent unless empty state).
- 2-column: Revenue chart card (8 cols) · Top clients list (4 cols) in Neutral Card. Recent invoices table below.

### 5.4 Invoice editor
- 2-column on desktop: **Form (5 cols)** in Neutral Cards — Client, Details, Line items (dnd-kit reorder), Adjustments (discount, PPN/PPh taxes), Notes & terms. **Preview (7 cols)** sticky on the right — A4 document as an Elevated artifact.

### 5.5 Invoice document (web view + PDF)
- A4 page, white (elevated charcoal in Dark Mode web preview; always crisp white paper in exported PDF), 48px margins.
- Header: business logo (12px radius) + name (`Winston Studio`) left; upright "Invoice" in serif 44px right with number below.
- Meta grid (Billed to · Issue date · Due date · Currency) + hairline items table + right-aligned totals block with **Amount due** inside a Peach callout (radius 16).
- Footer: bank transfer details (`BCA · 1234567890 · a.n. Winston Juliand`), notes, terms; "Pay online at tagihin-wjs.vercel.app/i/…" link.

### 5.6 Public invoice page
- Fog background; the document centered as a floating artifact (max 840px).
- Right rail (desktop) / bottom sheet (mobile): amount due in upright serif 64px, due date, filled "Pay now" + ghost "Download PDF", grayscale payment method badges.

## 6. Data visualization
- Lines: Sienna `#5d2a1a` (Dark Mode: warm peach `#f0b896`), 1.5–2px stroke, rounded caps; area fill optional `rgba(251,225,209,.5)`.
- No gridlines, no axis lines; month labels 14 Ash under the chart; values on hover in a popover tooltip.

## 7. Motion
- Duration 150–250 ms, easing `cubic-bezier(.2,.8,.2,1)`.
- Floating artifacts: subtle 6s idle float (`steep-float`) — disabled under `prefers-reduced-motion`.

## 8. Responsive
| Breakpoint | Behavior |
|---|---|
| < 640 | Display 40–48px, heading-lg 40px, heading 32px; single column; tables → cards; bottom tab bar; `ThemeToggle` raised to `bottom-20` above tab bar |
| 640–1023 | Two-column where useful; `ThemeToggle` at `bottom-6 right-6` |
| ≥ 1024 | Full layout, 4 hero artifacts, side-by-side editor |

## 9. Accessibility
- Contrast AA for all text in both Light and Editorial Dark Mode; focus visible ring 2px Ink (`#17191c` / Dark `#f4f4f6`) with 2px offset.
- Status is never color-only — badges always contain text (and glyphs where useful).
- All dialogs trap focus, close on Esc, return focus to trigger. Hit targets ≥ 44px on touch.

## 10. Do / Don't (Tagihin-specific)
| Do | Don't |
|---|---|
| Keep Display & Heading serif strictly upright at weight 400 | Force italic wordmark letters (`Tagihi*n*`) or single-word headline italic gimmicks |
| Use exactly one peach element per screen | Use bright light peach `#fbe1d1` on dark surfaces (use `#38231a` + `#f6cdb4` in Dark Mode) |
| Pair filled + ghost pills (9999px) for primary/secondary actions | Use square or 8px-radius buttons |
| Keep shadows only on artifacts, dialogs, popovers & theme toggle | Add shadows to Neutral Mist or Peach cards |
| Express status with text + shape + monochrome | Introduce green/red/blue/purple status colors |
| Let the invoice preview float like paper | Wrap the document in dense dashboard chrome |
