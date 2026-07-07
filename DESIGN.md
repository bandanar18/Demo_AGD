---
name: AGD 2.0
description: Marketplace logístico que conecta agentes aduanales con importadores y exportadores en Venezuela
colors:
  navy: "#00236f"
  navy-mid: "#1e3a8a"
  navy-light: "#dce1ff"
  orange: "#fd761a"
  orange-dark: "#9d4300"
  surface: "#faf8ff"
  surface-low: "#f4f3fa"
  white: "#ffffff"
  border: "#c5c5d3"
  border-low: "#e9e7ef"
  text: "#1a1b21"
  muted: "#444651"
  subtle: "#6b7280"
  success: "#12a05c"
  success-bg: "#d1fae5"
  warning: "#d97706"
  warning-bg: "#fef3c7"
  error: "#9d4300"
  error-bg: "#fff4eb"
  info: "#1d4ed8"
  info-bg: "#dbeafe"
typography:
  display:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.10em"
  data:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  pill: "999px"
  card: "14px"
  modal: "10px"
  btn: "8px"
  btn-sm: "6px"
  btn-lg: "10px"
spacing:
  page: "32px"
  card: "24px"
  gap-lg: "24px"
  gap-md: "16px"
  gap-sm: "8px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
    rounded: "{rounded.btn}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.navy-mid}"
    textColor: "{colors.white}"
  button-orange:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.white}"
    rounded: "{rounded.btn}"
    padding: "8px 16px"
  button-orange-hover:
    backgroundColor: "{colors.orange-dark}"
    textColor: "{colors.white}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.btn}"
    padding: "8px 16px"
  button-ghost-hover:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
  kpi-card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "20px 22px"
  badge-navy:
    backgroundColor: "{colors.navy-light}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
---

# Design System: AGD 2.0

## 1. Overview

**Creative North Star: "El Puerto de Control"**

AGD 2.0 is built around a single metaphor: the operations room of a major port — a place where professionals with real authority manage real cargo in real time. Every screen reflects that context. Information is dense and well-organized, not minimal and decorative. Status is always visible. Actions are deliberate. The interface recedes behind the work.

The palette is anchored in deep institutional navy (#00236f) — the color of expertise, of uniforms, of official documents. Against it, operational orange (#fd761a) fires only where it counts: active states, primary CTAs, status indicators that demand attention. The canvas is a barely-tinted cool white (#faf8ff) that reads as professional, not clinical. Shadows are navy-tinted rather than gray, ensuring depth feels atmospheric and on-brand even in neutral surfaces.

This system explicitly rejects two things. First: the look of Venezuelan and LATAM government portals — Verdana tables, 3px blue borders on every element, no hierarchy, no feedback, forms that feel like the 1990s. AGD is what professionals choose instead of those. Second: the generic SaaS dashboard with a white sidebar and a Tailwind card grid that could belong to any startup. Navy + orange is a committed identity; diluting it into the neutral SaaS band erases the differentiation.

**Key Characteristics:**
- Institutional weight without bureaucratic friction
- Dense information with clear scanning hierarchy (size, weight, color in strict cascade)
- Active orange as a scarcity signal — its rarity makes it directional
- Navy-tinted elevation that reads as atmospheric depth, not generic drop shadows
- Touch responses that feel physical: `translateY(1px)` on active buttons, shadow-md on hover cards

---

## 2. Colors: The Authority Palette

Two anchors carry the identity. Every other color serves an operational role.

### Primary
- **Deep Institutional Navy** (#00236f): The structural color. Sidebar, page headings, primary buttons, KPI values, active tab text, all elements that say "this is the platform." Approximately oklch(27% 0.14 263).
- **Navigation Navy** (#1e3a8a): The hover and elevated state of navy. Used as the primary button hover and the sidebar gradient endpoint. Approximately oklch(34% 0.16 263).
- **Navy Mist** (#dce1ff): Tinted background for navy badges and status chips. Light enough for text contrast, keeps the navy family without the full weight.

### Secondary
- **Operational Orange** (#fd761a): The only warm color in the system. Used exclusively on active states (tab underline, active nav items), primary CTAs when the action is initiating, icons paired with card titles, and status indicators requiring operator attention. Approximately oklch(65% 0.19 50). Its scarcity is the point.
- **Terracotta Deep** (#9d4300): The dark half of orange. Doubles as `--dp-orange-dark` (orange button hover) and `--dp-error` (error states). AGD uses authority-warm error signaling rather than red — this is intentional, not an oversight. Approximately oklch(43% 0.13 48).

### Neutral
- **Canvas** (#faf8ff): Page background. A micro-tinted cool white — not cream, not beige. The faint navy undertone ties it to the brand without reading as a distinct color.
- **Recessed Surface** (#f4f3fa): Table header backgrounds, secondary surface areas. One visual step below canvas.
- **Card White** (#ffffff): Card and panel backgrounds. Pure white creates the lift against canvas.
- **Boundary** (#c5c5d3): Default borders. Blue-gray; reads as structural, not decorative.
- **Whisper** (#e9e7ef): Dividers, inner borders, below boundary in visual weight.
- **Ink** (#1a1b21): All body text. Near-black with a faint cool cast matching the navy family.
- **Annotation** (#444651): Secondary text, labels, table body metadata, empty-state copy.
- **Ghost** (#6b7280): Tertiary text and placeholders. Use sparingly; contrast is borderline for body text.

### Semantic
- **Success** (#12a05c / bg #d1fae5): Completed operations, verified states, confirmed items.
- **Warning** (#d97706 / bg #fef3c7): Pending actions, expiring documents, soft deadlines.
- **Error** (#9d4300 / bg #fff4eb): Blocked operations, failed validations, rejected documents. Same hue family as orange by design.
- **Info** (#1d4ed8 / bg #dbeafe): Contextual guidance, non-urgent notifications.

### Named Rules
**The Scarcity Rule.** Orange appears on ≤15% of any given screen surface. When everything is orange, nothing is a signal. The primary CTA on a page may be orange. Every other action is navy or ghost. Never two orange buttons in the same visual zone.

**The No-Red Rule.** This system has no red. Error states use terracotta-deep (#9d4300). The institutional tone requires authority, not alarm. If the design starts adding red, the system has drifted.

---

## 3. Typography: Precision in a Single Voice

**Font:** Inter (with 'Segoe UI', system-ui, sans-serif fallbacks)

**Character:** AGD uses Inter across all weights without a secondary family. A single geometric humanist typeface delivers consistency at high information density, where font-switching introduces noise. Hierarchy is built entirely through weight (400 → 800) and scale, with tightly controlled tracking at both ends of the axis.

### Hierarchy
- **Display** (800 weight, 32px, line-height 1, tracking -0.02em): KPI values and operational metrics. Large numbers for scanning at a glance.
- **Title** (700 weight, 26px, line-height 1.2, tracking -0.02em): Page-level headings, one per view.
- **Headline** (700 weight, 15px, line-height 1.3): Section headings within cards. Uppercase at 12px when functioning as a structural label (`dp-card-title`).
- **Body** (400 weight, 14px, line-height 1.55): Default prose, form labels, quotation details. Max line length 65ch.
- **Data** (400–500 weight, 13px, line-height 1.45): Table cells, list items, metadata. The density workhorse.
- **Label** (700 weight, 10–11px, tracking +0.08em to +0.12em, uppercase): Table headers, card titles, KPI labels, badge text. All-caps with wide tracking reduces visual scale while maintaining legibility.

### Named Rules
**The Compress-at-the-Top Rule.** Title and display headings use negative tracking (-0.02em). Body and data text uses default tracking. Label text uses positive tracking (+0.08em+). The axis runs: display(−) → body(0) → label(+). Never add positive tracking to body copy.

**The Weight-Not-Size Rule.** Hierarchy is expressed through font weight and color first, not dramatic scale jumps. Avoid intermediate sizes (15px, 17px, 19px) without a clear role assignment.

---

## 4. Elevation

AGD uses persistent ambient elevation rather than flat-by-default. Navy-tinted shadows are always visible at rest, not only on interaction. This reflects the "El Puerto de Control" metaphor: depth is structural, like physical layers of an operations room.

**Tier 0 — Canvas** (#faf8ff): Page background. No shadow.

**Tier 1 — Card** (`0 2px 8px rgba(0,35,111,0.06)`): All `.dp-card` surfaces. The navy alpha (0.06) is subtle enough to not be dramatic, but the blue cast anchors it firmly in the brand identity. This shadow is always present.

**Tier 2 — Elevated** (`0 4px 16px rgba(0,35,111,0.10)`): Applied on hover (interactive cards) and elevated UI (modals, dropdowns, chat panel). The move from Tier 1 to Tier 2 is the primary hover signal for clickable surfaces.

**Tier 3 — Overlay** (`0 8px 40px rgba(0,0,0,0.20)`): Modals, full-screen drawers, floating panels. Higher saturation for decisive visual separation.

**Orange glow** (special case): Orange buttons carry `0 2px 10px rgba(253,118,26,0.30)` — the only non-navy shadow. Scoped exclusively to the orange button variant; reinforces urgency signaling.

### Named Rules
**The Ambient Layer Rule.** Cards are never fully flat. The 0.06 navy shadow is always present on `.dp-card`. Removing it collapses the depth hierarchy.

**The Navy Shadow Doctrine.** All shadows use `rgba(0,35,111,…)` at card and hover weight. Never `rgba(0,0,0,0.06)` for card-level shadows — the gray cast reads as generic.

---

## 5. Components

### Buttons

Institutional and tactile. `active: translateY(1px)` on all buttons is deliberate — it signals physical confidence. Five variants; do not invent a sixth without justifying it against these.

- **Shape:** 8px radius (default), 6px (small), 10px (large). Not pill, not square.
- **Primary (Navy):** `background: #00236f; color: #fff; padding: 8px 16px; font-size: 13px; font-weight: 600`. Hover: #1e3a8a. For workflow-confirming actions (submit, save, proceed).
- **Primary (Orange):** `background: #fd761a; color: #fff; box-shadow: 0 2px 10px rgba(253,118,26,0.30)`. Hover: #9d4300 with deeper glow. Reserve for the primary initiating CTA. Maximum one per visual zone.
- **Ghost:** `background: none; border: 1px solid #c5c5d3; color: #444651`. Hover: navy border, navy text. For secondary actions.
- **Danger Ghost:** `background: none; border: 1px solid #c5c5d3; color: #9d4300`. Hover: error-bg background, error border. For irreversible actions; always pair with a confirmation step.
- **Link:** `background: none; color: #1e3a8a; text-decoration: underline; 12px 600`. Hover: orange. For inline navigational actions within prose or table cells.

### Status Badges

Pill-shaped (999px radius), all-caps, 10px 700 with tracking +0.05em. Essential for status scanning across dense tables.

- **Navy** (bg #dce1ff, text #00236f): Active, en curso, procesando
- **Orange** (bg rgba(253,118,26,0.15), text #9d4300): Pendiente, en revisión
- **Success** (bg #d1fae5, text #065f46): Completado, aprobado, entregado
- **Warning** (bg #fef3c7, text #92400e): Vence pronto, requiere acción
- **Error** (bg #fff4eb, text #9d4300): Rechazado, bloqueado, vencido
- **Info** (bg #dbeafe, text #1e3a8a): Informativo, contextual
- **Neutral** (bg #f1f5f9, text #475569): Borrador, inactivo, archivado

### Cards

White surface (#fff) over canvas (#faf8ff). Always 14px radius and shadow-sm. Internal padding 24px. The `dp-card-header` pattern (orange icon 18px + uppercase navy title + optional action) is standard.

**KPI Cards** use a 3px top border as a state accent (navy/orange/success/warning/error). The top border is appropriate here as it is the primary state signal on a compact metric tile, not a decorative stripe.

### Inputs / Fields

No dedicated `dp-input` class exists currently. When building new inputs: `border: 1px solid #c5c5d3; border-radius: 8px; padding: 8px 12px; font-size: 14px; background: #fff; color: #1a1b21`. Focus: `border-color: #00236f; outline: none; box-shadow: 0 0 0 3px rgba(0,35,111,0.10)`. Error: `border-color: #9d4300; box-shadow: 0 0 0 3px rgba(157,67,0,0.10)`. Disabled: `background: #f4f3fa; color: #6b7280; cursor: not-allowed`.

### Navigation (Sidebar)

240px fixed sidebar with navy-to-blue gradient (`linear-gradient(180deg, #00236f 0%, #003b88 100%)`). Nav items: 13px 600, white at 0.8 opacity by default, 1.0 on hover. Active item: `background: rgba(255,255,255,0.12)` container at 10px radius with a 3px left white indicator. The sidebar active indicator strip is the one permitted use of a side-stripe border in this system — it is a navigation affordance with no content analog.

### Tables

Table headers: 10px 700 uppercase +0.08em tracking, muted color, surface-low background. Table cells: 13px 400, 12px 14px padding. Row hover: surface background. Last row has no bottom border. Overflow via scroll container.

### Timeline (Signature Component)

The operation timeline is the canonical way to communicate status history. A vertical sequence: 10px dot + event text + timestamp. Dot color maps to event type using the semantic palette. Preferred over a log table for user-facing status views because the temporal rhythm of dot-text-date is more scannable than tabular rows.

---

## 6. Do's and Don'ts

### Do:
- **Do** use navy (#00236f) as the structural authority color for page headings, the sidebar, and primary workflow-confirming actions.
- **Do** reserve orange (#fd761a) for the single most important initiating action on a screen, active navigation states, and status indicators requiring immediate attention.
- **Do** maintain the navy shadow tint (`rgba(0,35,111,…)`) on all card-level and hover-elevation shadows.
- **Do** use uppercase labels (+0.08em tracking, 700 weight, 10–12px) for table headers, card section labels, and badge text.
- **Do** use `.dp-badge` status chips for all status values in tables and lists — never plain colored text.
- **Do** mark every state explicitly: loading, error, empty, and success. Operational users cannot tolerate ambiguous UI states in a platform handling customs and legal documents.
- **Do** keep the page container at 1280px max-width with 32px padding. Density within those bounds is appropriate.

### Don't:
- **Don't** build interfaces that look like Venezuelan/LATAM government portals: no Verdana, no tables with primary-colored borders on every row, no inputs without visible focus states, no screens without loading and error states. AGD is what professionals use instead of those.
- **Don't** dilute the identity into generic SaaS: white sidebar, pale blue accent, identical card grids. Navy + orange is a committed brand — not a starter template to neutralize.
- **Don't** use orange as a background color for large surfaces. It belongs on buttons, chips, active indicators, and icons exclusively.
- **Don't** use border-left or border-right greater than 1px as a decorative colored stripe on cards, list items, or callouts. The sidebar nav indicator and KPI top-border are documented affordances; everything else must use full borders, background tints, or leading icons.
- **Don't** add positive letter-spacing to body or data text. Tracking (+em) belongs exclusively to label-weight uppercase text.
- **Don't** use the generic gray shadow `rgba(0,0,0,0.08)` for cards. The navy cast (`rgba(0,35,111,…)`) is required at card weight.
- **Don't** communicate status through color alone. Always pair status color with a text label. Color-only status fails color-blind users and violates WCAG 1.4.1.
- **Don't** introduce a third brand color. Navy (structure/authority) + orange (action/urgency) is the complete palette. Semantic greens, blues, and ambers exist only as status signals — never as brand accents.
