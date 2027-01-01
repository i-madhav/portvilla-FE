# Portvilla design guide

- **Status:** living reference. Update it in the same PR that changes a rule.
- **Scope:** `portvilla-LE/portvilla-LE` — every authenticated and public product route.
- **Companions:** [`decisions/2026-08-23-warm-voice-first-design-system.md`](decisions/2026-08-23-warm-voice-first-design-system.md) (what and why) and [`decisions/2026-09-05-promote-dashboard-design-system.md`](decisions/2026-09-05-promote-dashboard-design-system.md) (how it became the product).

## How to use this document

The 2026-08-23 decision doc establishes *what* the system is and *why*. This
document is the operational half: the exact values, the numbers behind them, the
rules for extending it, and the failure modes that have already cost us time.

**Precedence, highest first:**

1. The accepted decision docs. If this guide appears to contradict them, the
   decision docs win and this guide has a bug. The 2026-09-05 decision accepted
   the four amendments listed at the end of this guide, so they are now rules.
2. This guide.
3. Whatever the surrounding code happens to do. Much of the codebase predates
   both documents; see [Known debt](#17--known-debt).

**Before you add any visual value, in order:**

1. Is there a token for it? Use it.
2. Is there a token one step away? Use that instead, and change your design.
3. Does the value genuinely not exist in the system? Add it to the token source
   first, name it by role, then consume it by name. Never inline it "for now".

A design that needs a value outside these scales is usually a design that has
drifted, not a scale that is too small. The burden of proof is on the new value.

---

## 1 · The non-negotiables

Nine rules. Everything else in this document is elaboration.

1. **One accent hue.** Violet. Citron is the only second colour and it is spent
   only on *live* and *needs you*. There is no third.
2. **Ink is not a text colour below 60%.** `ink/45` measures 2.95:1 on paper. It
   is a hairline and icon-stroke value, never type. See [§3.3](#33-contrast-measured).
3. **No text below 12px, anywhere.** No body copy below 15px.
4. **One 4px base unit.** Legal spacing: 2, 4, 8, 12, 16, 20, 24, 32, 40, 48,
   64, 80, 96, 128. There is no 15px, no 37px, no exceptions.
5. **Proximity encodes hierarchy.** Related things sit closer than unrelated
   things — always, and before you reach for a border or a box.
6. **Every interactive element ships six states:** default, hover, active,
   focus-visible, disabled, and loading where it can load. No hover-only
   affordances.
7. **`focus-visible` is designed, never removed.** 2px ring, 2px offset, in the
   accent, offset against *its own ground*.
8. **Meaning is never carried by colour alone.** Pair it with an icon, a word,
   or a weight.
9. **Animate `transform` and `opacity`.** Not `width`, `height`, `top`, `left`.
   Transition named properties, never `all`.

---

## 2 · Token architecture

### 2.1 Three tiers

Tokens are layered, and a component may only reach for the last tier.

```
PALETTE   raw brand values as RGB channel triplets
          --pv-c-violet-rgb: 109 40 217;
          the only place a hex literal is allowed to exist
    ↓
RAMPS     the alpha steps that hue is actually used at, composed from the
          triplet so they cannot drift from it
          --pv-violet-28: rgb(var(--pv-c-violet-rgb) / 0.28);
    ↓
ROLES     what components name
          --pv-accent-border: var(--pv-violet-28);
```

The middle tier is the point. Before it existed, `#6D28D9` was written out at
eight different opacities across one stylesheet; changing the brand violet meant
finding all eight. Now it means editing one triplet.

**A component names a role, never a hue.** `border-color: var(--pv-border-accent)`
is correct. `border-color: var(--pv-violet-28)` is a layering violation even
though it renders identically — it hard-codes *which* hue means "accent".

### 2.2 Naming grammar

| Segment | Meaning | Examples |
| --- | --- | --- |
| `c-` | tier-1 palette | `--pv-c-ink`, `--pv-c-violet-rgb` |
| `<hue>-<alpha>` | tier-2 ramp, alpha as an integer percent | `--pv-ink-70`, `--pv-paper-82` |
| `fg`, `fg-2`, `fg-3`, `fg-4` | text, in descending prominence | `--pv-fg-2` |
| `surface`, `canvas`, `field` | backgrounds, by role | `--pv-surface-raised` |
| `border`, `border-strong` | edges | `--pv-border-accent` |
| `fill-` | interaction backgrounds | `--pv-fill-hover` |
| `-on-ink` | the same role, inverted for a dark ground | `--pv-fg-on-ink-2` |
| `s-<n>` | space, named by its pixel value | `--pv-s-16` |
| `r-` | radius | `--pv-r-card` |
| `t-` | time | `--pv-t-micro` |
| `ease-` | easing curve | `--pv-ease-enter` |
| `z-` | stacking layer | `--pv-z-dialog` |

Numeric suffixes on text roles (`fg-2`, `fg-3`) mean *rank*, not opacity. Numeric
suffixes on ramps (`ink-70`) mean *opacity*. Do not mix the two conventions.

### 2.3 Where tokens live

| Surface | Source | Consumed as |
| --- | --- | --- |
| Everything (canonical) | `src/styles/tokens.css`, one `:root` block | `var(--pv-…)` in feature stylesheets |
| Tailwind utilities (layout only) | `tailwind.config.ts`, which reads the variables above | class names such as `grid gap-4` |

One source. `tailwind.config.ts` defines no value of its own: every colour is
`rgb(var(--pv-c-…-rgb) / <alpha-value>)` and every scale points at a custom
property, so a token changed in `tokens.css` changes everywhere at once. The
former React style-object mirror (`shared-components/theme`) and the demo's own
token file are gone; inline `style={{}}` is reserved for genuinely dynamic
values (see [§14](#14--code-conventions)).

Stylesheets live beside what they style, in this order of loading:
`src/index.css` (font import, Tailwind directives) →
`src/styles/tokens.css` → `src/styles/base.css` (reset, focus, type classes,
utilities, motion vocabulary) → `src/shared-components/ui/ui.css` (primitives)
→ `src/pages/<feature>/<feature>.css`. Tailwind's preflight loads first on
purpose, so the product rules always win.

---

## 3 · Colour

### 3.1 Palette

Ten values. Nothing else is a Portvilla colour, except two that live only on the
landing ([L2](#amendments-for-the-landing-launch-16)): `lavender` `#DDD6FE` (the dawn
light) and `violet-night` `#3B1A78` (the dark section ground).

| Token | Hex | Role |
| --- | --- | --- |
| `paper` | `#F6F5F1` | Page ground |
| `paper-raised` | `#FFFFFF` | Cards, fields, tiles |
| `ink` | `#14131A` | Headings, primary action fill, blocking state |
| `violet` | `#6D28D9` | Agent state, active state, eyebrows, the accent |
| `violet-deep` | `#5B21B6` | Links and schema keys on white |
| `violet-soft` | `#A78BFA` | The accent when the ground is dark; landing orb glow |
| `citron` | `#D8F35A` | Live, needs-you, selection. **Never text.** |
| `citron-pale` | `#EDFBB4` | Landing orb core, supporting washes |
| `teal` | `#0891B2` | Data graphics only |
| `moss` | `#4D7C0F` | Data graphics only |

There is deliberately **no red and no green**. Violet expresses active, complete
and connected; ink expresses blocking and error, with the text label carrying the
exact meaning. This is what keeps the two-accent rule enforceable — an incidental
"success green" would immediately break it.

### 3.2 The two grounds

The product has exactly two grounds, and a component picks one and does not mix.

|  | **Paper ground** | **Ink ground** |
| --- | --- | --- |
| Where | Every product route: the dashboard's content, onboarding, auth, the public profile | The dashboard's sidebar, the setup card, the display-preview stage, toasts |
| Base | `paper` `#F6F5F1` | `ink` `#14131A`, or pure black where a design calls for it |
| Text | `ink` → `ink/70` → `ink/60` | `paper` → `paper/82` → `paper/62` |
| Accent | `violet` | `violet-soft` |
| Edges | `ink/8` hairline, `ink/12` on controls | `paper/18` hairline |
| Depth | Tinted shadows | Alpha-layered surfaces; shadows are invisible here |

An element on the ink ground carries `data-ground="ink"`; the type classes,
focus ring, buttons, skeletons and the brand mark invert from that attribute,
so a component never needs an "on-ink" variant of its own.

`violet` at `#6D28D9` is too dark to read on ink — that is the whole reason
`violet-soft` exists as a role, not as a decoration. Likewise `citron` is
unreadable as type on paper (1.14:1) but excellent on ink (16.89:1); on paper it
must be a *fill* with ink type on top, which measures 14.84:1.

### 3.3 Contrast, measured

Computed against the real ground, not estimated. **This table is the authority.**

**Ink ramp on `paper` `#F6F5F1`:**

| Step | Ratio | Verdict |
| --- | --- | --- |
| `ink` | 16.92:1 | Anything |
| `ink/90` | 13.04:1 | Anything |
| `ink/70` | 6.57:1 | **Body text — prefer this** |
| `ink/60` | 4.71:1 | Body text, with no margin |
| `ink/45` | **2.95:1** | **Non-text only** — fails even the 3:1 large-text floor |
| `ink/12` | 1.28:1 | Control borders |
| `ink/8` | 1.18:1 | Hairlines |

**Paper ramp on pure black:**

| Step | Ratio | Verdict |
| --- | --- | --- |
| `paper` | 19.25:1 | Anything |
| `paper/82` | 12.68:1 | Primary text on dark |
| `paper/62` | 7.28:1 | Secondary text on dark |
| `paper/42` | 3.70:1 | Non-text only |

**Accents:**

| Pair | Ratio | Verdict |
| --- | --- | --- |
| `violet` on paper | 6.51:1 | Text, icons, borders |
| `violet-deep` on white | 8.98:1 | Links on cards |
| `violet-soft` on black | 7.72:1 | Text and icons on dark |
| `citron` on black | 16.89:1 | Text on dark |
| `ink` on `citron` fill | 14.84:1 | The live chip |
| `moss` on paper | 4.58:1 | Body-size text, just |
| `teal` on paper | 3.38:1 | **Large or bold only** — never body |
| `citron` on paper | **1.14:1** | **Never text.** Fill only |

**Thresholds we hold to:** body ≥ 4.5:1; text ≥ 19px or bold ≥ 3:1; interactive
borders ≥ 1.5:1 against their own background.

**Alphas must be measured against the ground they land on, not against the base
colour.** This has bitten us once already: a `paper/56` label was specified
against black (6.01:1, fine) but rendered on a violet gradient wash, where it
measured 4.25:1 and read as muddy. If a translucent surface can drift under
text, either pin the backdrop with a scrim or raise the step.

### 3.4 The accent budget

- Violet is scarce: the primary action, the active state, and at most one focal
  accent per view. **If more than ~10% of the pixels are accent, the design has
  failed**, not the palette.
- Citron is scarcer still: *live* and *needs you*. Nothing else.
- Neutrals carry the accent's hue at 2–6% saturation. `ink` `#14131A` is already
  a violet-tinted near-black. Never introduce a pure grey.
- **Never `#000` or `#FFF` as a text or surface value.** Pure black appears in
  exactly one place — the dashboard's ground, because the signed-off wireframe
  specified it — and pure white only as `paper-raised`.

---

## 4 · Typography

### 4.1 Families

| Family | Weights | Carries |
| --- | --- | --- |
| Bricolage Grotesque | 300, 400, 600, 700, 800 | Human language; headings in every density |
| Inter | 400, 500, 600 | Running UI text and table cells in the app density only ([§4.4](#44-two-densities)) |
| IBM Plex Mono | 400, 500, 600 | System language: keys, state, telemetry, counts, section order |

Three families in the product since UI v2 (2026-12-06). Inter exists because
Bricolage's quirks show at 12–13px in dense tables; it never sets a heading, and
outside `data-density="app"` it does not appear. The landing alone adds a fourth,
Newsreader 400/500, for its display headlines ([L1](#amendments-for-the-landing-launch-16));
it is loaded by the landing page and nowhere else. The mono/sans split is semantic, not
decorative — if you cannot say whether a string is human or system language, it
is human language.

### 4.2 Scale

Seven steps, roughly a 1.2 ratio. **Every piece of text maps to one step; there
are no ad-hoc sizes.**

| Step | Size | Line height | Tracking | Used for |
| --- | --- | --- | --- | --- |
| `display` | `clamp(32px, 3.6vw, 46px)` | 1.05 | −0.038em | Page display headings |
| `metric` | `clamp(24px, 2.2vw, 28px)` | 1.05 | −0.025em | Headline numbers |
| `xl` | 20px | 1.2 | −0.025em | Section headings |
| `lg` | 18.5px | 1.5 | −0.025em | Lede, entity names, quotes |
| `md` | 15px | 1.6 | −0.01em | **Body**, nav labels, subheads |
| `xs` | 13px | 1.5 | 0 | Meta, controls, table cells |
| `2xs` | 12px | 1.3 | +0.12em | Mono uppercase micro-labels |

The marketing/landing scale (`h1` `clamp(46px, 7.4vw, 104px)`, `h2`
`clamp(34px, 4.4vw, 58px)`) is a separate register for the public surfaces and
does not appear inside the application shell. It also carries two landing-only sizes:
`--pv-text-numeral` (the facts' numerals) and `--pv-text-wordmark` (the footer's outline
wordmark).

There is one size outside the scale: form controls are 16px (`--pv-text-field`)
because iOS zooms the viewport on focus for anything smaller. It is a control
size, not a text step, and it appears only on `.pv-field`.

**Responsive sizing is a `clamp()` on the step, never a second step.** When the
metric value needed to shrink on phones we changed `--pv-text-metric` to a clamp
rather than adding a 24px override — the scale stays at seven regardless of
viewport. A media query that sets a raw `font-size` is a bug.

### 4.3 Rules

- **Weight carries hierarchy more cheaply than size.** Prefer three weights at
  three sizes over six sizes at one weight. Our body and our subheads are the
  same 15px; only weight separates them.
- **Line height:** 1.05 for display, 1.2–1.3 for headings and labels, 1.5–1.6 for
  reading. Six values total, each tied to the size it belongs with.
- **Tracking:** four steps only. Negative grows with size (−0.038em display,
  −0.025em headings, −0.01em body-ish); positive only on uppercase mono
  (+0.12em). Values within 0.005em of each other are drift, not design.
- **Measure:** body copy 60–75ch. Display headings cap at 20ch; ledes at 62ch;
  prose in empty states at 44ch. Body copy caps at 700px, section intros at 720px.
- **Wrapping:** headlines `text-wrap: balance`; paragraphs `text-wrap: pretty`.
- **Numerals:** every number in a table, metric, badge or timestamp uses
  `font-variant-numeric: tabular-nums`. Always. A column of figures that does not
  align is the fastest way to look unfinished.
- **Never centre a block of body copy.** Vertical rhythm beats horizontal symmetry.
- Inputs stay at 16px minimum to avoid iOS viewport zoom — except in the app
  density with a fine pointer, where no zoom can happen and they drop to 13px.

### 4.4 Two densities

*(UI v2, `docs/plan/ui-v2/plan.md` decision 1.)* The owner's screens are a tool
used every day; the visitor page, auth and onboarding are read once. They share
one system at two scales. Components read **role tokens**; the shell of the
owner's screens carries `data-density="app"`, and `tokens.css` re-maps the
roles under that attribute. Nothing else may select on `data-density`.

| Role | Expressive (`:root`) | App |
| --- | --- | --- |
| `--pv-font-ui` | Bricolage | Inter |
| `--pv-text-ui` · `--pv-text-meta` | 15px · 13px | 13px · 12px |
| `--pv-title-page` · `--pv-title-section` | `display` · 20px | 20px · 16px |
| `--pv-text-lede` | 18.5px | 13px |
| `--pv-control-sm/md/lg` | 32 · 36 · 44px | 28 · 32 · 36px |
| `--pv-r-control` · `--pv-r-tag` | pill · pill | 6px · 4px |
| `--pv-r-card` · `--pv-r-tile` · `--pv-r-field` | 20 · 12 · 18px | 8 · 6 · 6px |
| `--pv-surface` · `--pv-shadow-card` | white/84 · tinted | white · none (hairlines carry structure) |

Write a component against the role (`--pv-text-ui`, `--pv-r-control`), never the
step, whenever its size should follow the density. A step (`--pv-text-xs`) is
for something that is the same size everywhere — a mono micro-label, a 13px
button label.

---

## 5 · Space and rhythm

**Base unit 4px.** Legal values: `2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80,
96, 128`. Anything else is a bug.

**Proximity is the hierarchy tool.** Use it before borders, before boxes, before
colour.

| Relationship | Gap |
| --- | --- |
| Label → its field | 6–8px |
| Field → next field | 16–20px |
| Item → item in a list | 4px (dense) to 12px |
| Group → group | 32–48px |
| Section → section | 64px in-app; 110px on marketing pages |

- Content width 1180px, widening to 1600px above 1440px (it was 1320px until 2026-09-27; on a 1920px screen that left the view floating in ~190px gutters).
- Page gutter 34px where space permits, 20px on narrow screens; the in-app card
  uses 40px / 24px / 16px at the three breakpoints.
- Multi-item content uses auto-fit grids with 14–20px gaps. **Do not hard-code
  breakpoint column counts** where an auto-fit grid will do.
- Major marketing sections: 110px vertical padding with one `ink/8` top hairline.
- **Optical beats mathematical.** Nudge an icon 1px, pull a quotation mark into
  the margin, tighten after a period. When you do, say so in a comment — the next
  person will otherwise "fix" it back onto the grid.

---

## 6 · Radius

One ladder, held consistently. Mixed 4px and 16px on sibling elements is the
fastest way to look amateur.

| Step | Value | Used for |
| --- | --- | --- |
| `xs` | 4px | Checkboxes, the smallest inset marks |
| `sm` | 8px | Icon tiles, chips, small controls, inset panels |
| `tile` | 12px | Nav items, segmented controls, dense surfaces (`--pv-r-tile`) |
| `field` | 18px | Form fields, option cards (`--pv-r-field`) |
| `card` | 20px | Cards |
| `stage` | 28px | Stage panels, drawers, modals |
| `pill` | 999px | Round things: dots, meters, avatars. Controls and tags reach it only through `--pv-r-control` / `--pv-r-tag` ([§4.4](#44-two-densities)) |

**Nesting rule: inner radius = outer radius − padding.** A 20px card with 8px
padding holds a 12px child. Never nest equal radii; a 20px box inside a 20px box
reads as a mistake even when nobody can say why.

Where a border wraps a radius — a gradient hairline, a focus ring — the outer
radius is the inner plus the border width. Our spectrum frame is 21px around a
20px card for exactly this reason.

---

## 7 · Elevation and edges

The two grounds express depth differently, and that is deliberate.

**On paper** — the app's own tinted shadows. Never black at 0.1.

| Token | Value |
| --- | --- |
| `shadow-card` | `0 10px 28px rgba(20,19,26,.045)` |
| `shadow-lift` | `0 14px 40px rgba(20,19,26,.05)` |
| `shadow-stage` | `0 26px 70px rgba(20,19,26,.08)` |
| `shadow-cta` | `0 16px 40px rgba(20,19,26,.20)` |

**On ink** — shadows are invisible against a dark ground, so depth comes from
alpha-layered surfaces and hairlines instead. A light card floating on black gets
a violet halo rather than a shadow. Shadows are reserved for true overlays
(drawer, modal, toast), where the scrim gives them something to read against.

**Hairlines carry more than shadows do.** 1px at 6–12% alpha, plus a very small
shadow, reads more expensive than a large shadow. Glass cards are translucent
raised paper, 20px blur, `ink/8` border, low neutral shadow.

**Card hover changes the border to violet at 45% and lifts 4px. Nothing else** —
no scale, no recolour, no shadow change. This is specified in the decision doc
and it is the single most-violated rule in the codebase.

---

## 8 · Motion

### 8.1 Durations and easings

| Token | Value | Used for |
| --- | --- | --- |
| `t-micro` | 160ms | Hover and press feedback |
| `t-quick` | 200ms | State changes |
| `t-enter` | 280ms | Entrances, drawer, collapse |
| `t-settle` | 420ms | Travelling indicators, staggered entrances |
| `t-stagger` | 40ms | Between staggered siblings |

| Curve | Value | Used for |
| --- | --- | --- |
| `ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | Anything arriving |
| `ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Anything leaving |
| `ease-hover` | `cubic-bezier(0.2, 0, 0, 1)` | Hover and press |
| `ease-settle` | `cubic-bezier(0.34, 1.28, 0.64, 1)` | A travelling element, with a slight overshoot |

`linear` is only for spinners, progress, and continuous ambient loops. Nothing
in the interface exceeds 420ms.

### 8.2 Rules

- **Animate `transform` and `opacity`.** Where a real layout change is
  unavoidable — a panel that genuinely reclaims space — transition the one
  layout property (`grid-template-columns`) and say why in a comment. Faking it
  with a transform leaves content measured for the wrong width.
- **Transition named properties, never `all`.**
- **Stagger entrances at 40ms.** Enough to read as a sequence, not enough to wait for.
- **Restraint is a design decision.** A calm surface does not get scroll animation.
  The one exception is the landing's intro ([L3](#amendments-for-the-landing-launch-16)):
  it follows scroll position rather than time, so neither this rule nor the 420ms cap
  applies to it.
- **Everything decorative is disabled under `prefers-reduced-motion: reduce`** —
  by name, not with a blanket `!important` reset. Meaningful transitions collapse
  to 1ms so the end state still applies instantly.

### 8.3 Ambient loops

Long-running background motion has its own rules, learned the hard way:

- **Never `animation-direction: alternate` with an ease curve.** The layer
  decelerates to a dead stop and reverses, twice per cycle. It reads as *stuck*.
  Use a closed loop where `0%` and `100%` are the same waypoint, with `linear`
  timing, so velocity never breaks.
- **Trace paths with ≥8 waypoints.** Direction changes then stay under 45°, which
  is imperceptible on a soft gradient. Four waypoints show corners.
- **Hold scale constant** in an ambient loop. A pulsing scale has to turn around
  somewhere, and that turnaround is a stall.
- **Tiled textures must translate by whole multiples of the tile.** A 180×180
  grain crawling `(180px, 90px)` lands half a tile out of register and snaps
  every cycle.
- **Give the layer enough overhang** that its edge never swings into view — the
  overhang must exceed the largest translation.
- **Choose near-coprime periods** so the composite does not visibly repeat.
- **Light goes where there is no type.** Park the bright part of an ambient
  gradient in the empty region, and pin the region that carries text with a
  scrim. Do not rely on the animation happening to be dark at that moment.

---

## 9 · Iconography

- **One family, one stroke weight.** Inline SVG, 24-unit viewBox,
  `stroke-width: 1.5`, `stroke-linecap: round`, `stroke-linejoin: round`,
  `fill: none`, `stroke: currentColor`.
- **Three sizes: 14 / 16 / 20px.** Named, never numeric at the call site — a
  component takes `size="sm|md|lg"` and CSS resolves it from a token.
- The repository has **no icon package installed** and hand-rolls its SVGs. Do
  not add one without a decision doc; do match the existing stroke conventions.
- Every icon is `aria-hidden="true"` and `focusable="false"` unless it is the
  sole content of a control, in which case the control carries an `aria-label`.
- **Emoji are never icons.**

---

## 10 · Components

### 10.1 The contract

The canonical module is `src/shared-components/ui`, one component per file,
styled in `ui.css`: `Button` (`primary | secondary | action | tertiary`, `danger`,
`sm | md | lg`), `IconButton`, `Panel`, `SpectrumFrame`, `SectionHead`, `Chip`,
`Tag`, `Field` with
`InputField` / `TextareaField` / `SelectField` / `CheckboxField` / `SearchInput`,
`Segmented`, `Tabs`, `Checkbox`, `MetricRow`, `ProgressRing`, `Meter`,
`Skeleton`, `EmptyState`, `ErrorState`, `Notice`, `Drawer`, `Modal`,
`DetailItem`, `Brand`, `SplitShell`, `AuthShell` (built on `SplitShell`). **A page chooses a variant; it does not
recreate the treatment.** Feature components may compose primitives but must
not copy their class strings or colours. There is no implicit primary button:
the default is `secondary`, and every primary action says `variant="primary"`,
which is how the accent budget in [§3.4](#34-the-accent-budget) is enforced in
code.

**Button tiers** (UI v2):

| Tier | Looks | For | Rule |
| --- | --- | --- | --- |
| `primary` | Ink fill (paper on the ink ground) | The one commit of a view: Save, Create, Sign in | One per view |
| `secondary` | Hairline border, white | Alternatives: Preview, Copy, Edit | The default |
| `action` | Violet fill, white label, icon | Starts AI or voice: Draft, Talk, Test call | `icon` is required by type |
| `tertiary` | Text only | Cancel, dismiss, inline links | — |

Destructive is `danger` on `secondary` or `tertiary` — ink outline that inverts
on hover — never a fifth colour, and where it can be undone it comes with an
undo toast instead of a confirm. The type forbids `danger` on `primary` and
`action`.

**`Tag` vs `Chip`.** A `Tag` is a status (Live, Indexing, Password): 20px, the
tag corner, tones `neutral | accent | info | success | live`; teal and moss fail
as 12px text, so `info` and `success` show a dot and keep ink words. A `Chip` is
a value the owner entered (a skill, a technology) or one they can remove.

**Tables** are a plain `<table class="pv-table">`: 36px head, 40px rows, `pv-num`
on a numeric column's `<th>` and `<td>`s (right-aligned tabular mono),
`data-selected="true"` on a row for the violet edge. There is no table
component.

Presentational components take props and hold no data. Data access sits at the
page or layout level. This is what makes a screen portable between mock and real
data without a rewrite.

### 10.2 Six states, every time

| State | Requirement |
| --- | --- |
| Default | — |
| Hover | Colour or border change. Never the only affordance |
| Active / pressed | Visible; a 1px translate is enough |
| `focus-visible` | 2px ring, 2px offset, accent, **offset against its own ground** |
| Disabled | `opacity: 0.45`, `cursor: not-allowed`, pointer events off |
| Loading | Where the control can load; `aria-busy`, and the label stays |

### 10.3 The unhappy paths

Every view that can be empty, slow, or broken ships all three. They are not
optional polish; a screen without them is not finished.

- **Loading — content-shaped skeletons, never spinners.** The skeleton mirrors
  the shape of what is coming, including its corner radius, and inverts with its
  ground (a dark card gets a dark skeleton).
- **Empty — a reason and exactly one action.** Never a shrug. Distinguish "you
  have nothing yet" from "your filter excluded everything": they need different
  words and different actions.
- **Error — inline and recoverable, with a working retry.** Scope the failure
  honestly: *"Your knowledge is safe — only this list failed to fetch."* One
  region failing must not blank the page.
- **Truncation** — a strategy per field. Single-line ellipsis with a `title`, or
  a two-line clamp. Every data set must contain a string long enough to test it.

### 10.4 Hit targets

≥44×44px on touch, ≥32×32px on desktop pointers. **Grow the target, not the
box** — a 20px checkbox sits inside a 32px button; a text-only "Open" link gets
`min-height: 32px`. Compact variants are reserved for dense secondary actions.

### 10.5 Overlays

- Drawers, modals and toasts **portal to `<body>` and position against the
  viewport**, inset by the same `--pv-inset` as the shell. An `overflow`
  ancestor clips absolutely-positioned descendants; a drawer written inline
  inside a scroll region is cropped to it and scrolls away with the content
  behind it.
- Every dialog: `role="dialog"`, `aria-modal`, `aria-labelledby`, Escape to
  close, focus moved in on open and returned to the opener on close, Tab trapped
  while open.
- The scrim is dismissable. The overlay host is `pointer-events: none` with the
  overlay itself `auto`.

---

## 11 · Layout and responsive

**Three breakpoints minimum: ~640, ~1024, ~1440.**

Content must **genuinely reflow** — reorder, change density, collapse
navigation. Stacking everything into one column is not responsive design.

Worked example, the owner's app frame (`AppShell`, UI v2 Phase 1):

| Width | Behaviour |
| --- | --- |
| ≥1440 | 220px ink sidebar, 56px top bar, 1600px content, 4-up metrics |
| 1024–1440 | Same frame, 1180px content |
| <1024 | The sidebar leaves the grid and becomes a drawer behind the top bar's menu button: a modal dialog, focus held inside, Escape and any route change close it; 2-up metrics fold; tables scroll inside their card |
| Touch, any width | Every control is 44px under the app density (§10.4); type and corners stay dense |

The frame sets `data-density="app"` on itself and on `<body>` while mounted, so
drawers, modals and toasts portalled to `<body>` are dense too.

The other full-screen shells (2026-09-27 — no screen is a lone column floating
in the middle of a wide viewport any more):

| Surface | ≥1024 | <1024 |
| --- | --- | --- |
| `SplitShell` — sign-in, sign-up, onboarding | Ink panel (≥400px, 36%) with the brand and context — the pitch, or the setup route with done/current/next — sticky beside a paper pane holding the one task; the form keeps its reading width inside that pane | Panel drops out; brand above one column |
| Public profile | Top bar; reading column (340–440px) beside the agent's stage, which takes the rest of the width and stays in view (sticky, full height). Idle stage: introduction, primary button, three "Try asking" prompts drawn from the profile | One column; the agent docks at the bottom, **opaque** and compact (button + one line) |
| Not found / error / locked | Brand top-left, the message, one way on | Same |

- **Never let the page scroll horizontally.** Wide tables, code blocks and
  diagrams get their own `overflow-x: auto` container.
- A table with a `min-width` larger than a phone is a scroll trap. Below 640px,
  reflow it into cards carrying the same actions.
- Fluid type via `clamp()` for display sizes; fixed steps for body.
- Imagery: no external URLs for decoration. Build placeholders from the palette —
  layered gradients, geometric SVG, dot and line patterns — so they look
  intentional rather than broken.

---

## 12 · Accessibility

Non-negotiable, and cheap if done from the start.

- **Semantic HTML.** Real landmarks, headings that descend without skipping, real
  `<button>` for actions and `<a>` for navigation, labels tied to inputs. `aria-*`
  only where semantics genuinely fall short.
- **Contrast** per [§3.3](#33-contrast-measured). Measure against the rendered
  ground; do not estimate.
- **Focus** is always visible and always offset against its own ground. The
  app's `.pv-focusable` offsets against `paper`, which draws a bright halo on a
  dark surface — dark grounds need their own offset colour.
- **Never encode meaning in colour alone.** The outcome chip carries an icon and
  a word, not just a tint.
- **Decorative layers are `aria-hidden`.** Ambient gradients, grain, starbursts,
  the landing's valley layers and orbs.
- When a label is visually hidden, or a count sits beside it — a sidebar item
  with a badge — the control carries the **whole** accessible name, including
  the count. A number
  visible only to sighted users is a bug.
- Tab strips implement roving arrow-key movement, or they should not claim
  `role="tablist"`.
- `prefers-reduced-motion` is honoured for everything decorative.

---

## 13 · Content and copy

- **Real, domain-specific text. Zero lorem ipsum, zero "Card Title".**
- Copy describes mechanism in short, direct statements. No unsupported marketing
  claims.
- Microcopy is short, human, and specific. **Never "Learn more".** Never the
  reflexive "Get Started" + "Learn More" pair.
- System language — keys, state, counts, telemetry — is mono and often uppercase.
  Human language is sans.
- Numbers shown to a user must be true. A headline figure is the sum of the rows
  beneath it, computed rather than typed, so a reviewer can check the arithmetic
  by counting.
- Error copy says what failed, what is still safe, and what to do next.
- **Read it aloud.** If a human would not say it, rewrite it.

---

## 14 · Code conventions

- **All CSS in one place per feature** (`src/pages/<feature>/<feature>.css`),
  ordered: layout → components → states → responsive → motion. Tokens, reset
  and base live once in `src/styles/`; primitives once in `ui.css`.
- **No `!important`.** Reduced-motion resets disable animations by name.
- **No dead CSS, no duplicated rules.**
- **No inline styles except for genuinely dynamic values** — a computed
  `transform`, a measured offset, a per-instance skeleton dimension. A static
  colour or radius in a `style={{}}` is a bug. Radius and colour are *never*
  dynamic; move them to a class.
- Class names are prefixed `pv-` app-wide; the demo's few remaining classes of
  its own keep `dx-` so deleting the demo is safe.
- **Module layout.** A feature folder holds `components/`, `views/` or `steps/`
  or `sections/`, `hooks/`, `lib/` and its stylesheet. Only the entry component
  sits at the root. A helper used by more than one feature lives in
  `src/lib/<domain>/` (`format`, `profile`, `ui`); a hook used by more than one
  feature in `src/hooks/`. DTO defaults come from `src/lib/profile/entryFactories.ts`
  and enum labels from `src/lib/profile/options.ts` — never from a component.
- Scope a feature's styles under its root class so nothing leaks.
- Comments explain **why**, especially for anything optical, anything that looks
  wrong but is right, and anything load-bearing that a cleanup would remove.

---

## 15 · Failure modes

Every one of these has already cost us time. They are cheap to avoid and
expensive to debug because most of them fail *silently*.

| Symptom | Cause | Fix |
| --- | --- | --- |
| Ambient animation feels stuck | `alternate` + an ease curve stalls at both ends | Closed loop, `linear`, ≥8 waypoints |
| Texture snaps every cycle | Tile translated by a non-multiple of its size | Translate whole tiles; overhang > translation |
| SVG gradient renders black or invisible | Default `objectBoundingBox` units on a zero-width element (a line) | `gradientUnits="userSpaceOnUse"` with explicit centre and radius |
| Element renders black for no reason | An invalid `var()` — usually a renamed token — computes to the initial value | Run the token cross-check ([§16](#16--verification)) |
| Drawer is cropped / scrolls away | Rendered inside an `overflow` ancestor | Portal to a host outside the scroll container |
| Focus returns to the opener mid-interaction | An effect depends on an inline callback that is new every render | Hold the callback in a ref; depend on `open` alone |
| Toast never dismisses | Same cause — the timer restarts every render | Same fix |
| Card overflows the viewport | Flex item's default `min-width: auto` | `min-width: 0` |
| Scroll container does not scroll | Grid item's default `min-height: auto` | `min-height: 0` |
| Generic component's union prop widens to `string` | A `useState` setter's parameter type participates in inference | Wrap the handler parameter in `NoInfer<T>` |
| Text is legible in review, muddy in production | Alpha measured against the base colour, not the rendered backdrop | Measure the render; pin the backdrop with a scrim |
| Fast-refresh warning on a component file | A non-component export | Move helpers to their own module |

---

## 16 · Verification

Run these before opening a PR that touches design. They are greps, not opinions.

**Every token is defined once and consumed.** This catches renamed tokens, which
otherwise render as an invalid `var()` — silently black, and easy to miss in
review. The expected leftovers are runtime variables, each written inline by
exactly one component, plus one template: `--pv-amp` (the presence disc, from an
animation frame); `--pv-i` (a slide line's place in the entrance stagger,
`rise()` / `TimelineSlide`); `--pv-k` (a word's index in a split heading,
`slides/parts.tsx`); `--pv-mx` / `--pv-my` (a generated cover's mark position)
and `--pv-seed-0` … `--pv-seed-8` (the slide seed, `SlideGround` and
`GeneratedCover`); `--pv-hs-x` / `--pv-hs-y` / `--pv-hs-w` / `--pv-hs-h` (a
hotspot's region in image percentages, `WorkSlide`'s hotspot view and
`HotspotEditor`) and `--pv-hs-scale` (the hotspot view's zoom); and `--pv-c-`, the template in `tailwind.config.ts`. Anything
else in that list is a typo or a renamed token.

```bash
grep -rhoE "var\(--pv-[a-z0-9-]+" src tailwind.config.ts --include='*.css' --include='*.tsx' --include='*.ts' \
  | sed 's/var(//' | sort -u > /tmp/used.txt
grep -oE "^  --pv-[a-z0-9-]+" src/styles/tokens.css | tr -d ' ' | sort -u > /tmp/def.txt
comm -23 /tmp/used.txt /tmp/def.txt   # used but undefined — only --pv-amp and --pv-c-
comm -13 /tmp/used.txt /tmp/def.txt   # defined but unused  — must be empty
```

**No literal leaks outside the token source** (run over every stylesheet except
`tokens.css`):

```bash
for f in src/styles/base.css src/shared-components/ui/ui.css src/pages/*/*.css; do
  grep -nE "(rgba?\([0-9]|#[0-9A-Fa-f]{3,8})" "$f" | grep -v mask   # expect none
  grep -n "font-family: '" "$f"                                      # expect none
  grep -o "font-size: [^;]*" "$f" | sort -u                           # expect ≤8, all var()
done
```

**Spacing is on the scale** — every captured value must be a `var()`, so this
prints nothing:

```bash
grep -rhoE "(padding|margin|gap)[a-z-]*: [^;]*" src/styles/base.css src/shared-components/ui src/pages --include='*.css' | grep -oE "[0-9.]+px"
```

**Inline styles are dynamic only.** This must list only transforms, measured
sizes and user images:

```bash
grep -rn 'style={' src --include='*.tsx'
```

**Button tiers and densities** (UI v2) — each prints nothing:

```bash
grep -rnE "variant=\"(default|ghost|danger)\"|'(ghost|default)'" src --include='*.tsx' | grep -i variant
grep -rnE "data-variant='(default|ghost|danger)'" src --include='*.css'
grep -rln "data-density" src --include='*.css' | grep -vE "styles/(tokens|base)\.css"
```

The last one holds decision 1: only the token source and `base.css` know about
densities; a component that styles itself per density is a second system.

**No `!important`:** `grep -rn '!important' src --include='*.css'` prints nothing.

**No hex colours in markup either:** `grep -rn "#[0-9a-fA-F]\{3,6\}" src/pages
src/shared-components | grep -v tokens.css` lists only luminance masks — the
`#000` in `ui.css`'s spectrum ring and the `#FFFFFF` stops of `Starburst`'s dot
mask. A mask is "keep / drop", not a colour, so it must not follow a palette
token that could change.

**By eye, before you call it done:**

- Pick five spacing values at random. All on the scale?
- Squint. Are the three loudest things the three you intended?
- Tab through every control. Is the ring always visible, always offset correctly?
- Throttle the network. Do skeletons appear, shaped like the content?
- Empty every list. Reason plus one action?
- Read the copy aloud. Does a human talk like that?
- Resize through all three breakpoints. Does anything scroll sideways?
- Turn on reduced motion. Is everything still usable and still correct?

Rendering and measuring beats estimating. A headless screenshot plus a contrast
computation on the actual pixels catches things that look fine in code review —
that is how the `paper/56` failure was found, and how the starburst was found
rendering black twice.

---

## 17 · Known debt

Stated plainly so nobody mistakes the current code for the intended system.

1. **Fonts load from Google Fonts at runtime.** Self-hosting is a deployment
   hardening task if offline rendering or third-party request elimination is
   required.
2. **No icon or chart package.** Both are hand-rolled. Fine today; a decision
   doc before either is added.
3. **`/demo/dashboard` still exists** as a working specimen of the Conversations
   and Access views, whose API does not exist yet. It runs on the shared
   primitives and the dashboard stylesheet, so it duplicates nothing; delete
   the directory and its two lines in `@routes/index` when those features ship.
4. **Tailwind utilities remain for layout** in a few places. They read from the
   tokens, so they are not a second system, but a class such as `p-7` is off the
   spacing scale and must not be introduced.

Resolved by the 2026-09-05 decision: the three styling systems, the three token
sources, `ink/45` as a text colour, and the 11.5px meta step. Resolved by launch
1.6 (2026-12-08): the landing sequence's own inline styles and hex values; the
landing at `/` is now built on this system.

---

## Amendments to the 2026-08-23 decision

These conflicted with the 2026-08-23 decision doc and were **accepted by the
2026-09-05 decision**. They are recorded here with their evidence; the rules
above already reflect them.

**A1 · `ink/45` is not a text colour.** *(accepted)*
The decision doc assigns it "Meta text and tertiary labels". Measured, it is
2.95:1 on paper — below the 4.5:1 body threshold *and* below the 3:1 large-text
threshold. Proposal: `ink/45` becomes non-text only (hairlines, icon strokes,
placeholders); tertiary text moves to `ink/60` (4.71:1) and body text to `ink/70`
(6.57:1). The decision doc's "body text = `ink/60`" passes but with no margin, so
`ink/70` is the safer default. *The demo dashboard already follows this.*

**A2 · Raise the mono meta step from 11.5px to 12px.** *(accepted)*
11.5px is below the legibility floor this guide sets, and the half-pixel renders
inconsistently across platforms. Proposal: `theme.fontSize.label` becomes 12px,
keeping the +0.12em tracking. Cost: a slightly wider uppercase label in a few
dense rows. *The demo dashboard already uses 12px.*

**A3 · Extend the radius ladder at the small end.** *(accepted)*
The decision doc lists "pill, 18px tiles and fields, 20px cards, 28px stage".
Dense surfaces — nav items, segmented controls, chips, checkboxes — have no legal
value below 18px, which forced ad-hoc radii. Proposal: add 4px, 8px and a 12px
dense tile, keeping 18px as the *form-field* tile. This makes the nesting rule
satisfiable on dense surfaces, where 18px inside 20px violates it.

**A4 · Name the ink ground.** *(accepted)*
The decision doc describes one light system. The demo dashboard introduces a
dark ground under a wireframe mandate, and it needs the inverted role set
(`fg-on-ink`, `border-on-ink`, `accent-on-ink`) to be legitimate rather than
exceptional. Proposal: recognise two grounds as in [§3.2](#32-the-two-grounds),
with the paper ground as the default and the ink ground requiring a stated
reason. This is additive — it does not change any existing screen.

## Amendments for the landing (launch 1.6)

Accepted by the owner on 2026-12-08 for the landing at `/`
(`src/pages/landing/`). They apply there and nowhere else; the build plan is
`docs/plan/launch/phase-1/landing/build-plan.md` in the docs repository.

**L1 · Newsreader for landing display headlines.** *(accepted)*
The landing's headlines are set in Newsreader 400/500 (`--pv-font-serif`). The
landing page loads it with its own `<link>`, so the product never downloads it,
and it never appears in body copy, controls or the application shell.

**L2 · Landing-only tokens.** *(accepted)*
`lavender` and `violet-night` (colour, [§3.1](#31-palette)); `--pv-text-numeral`
and `--pv-text-wordmark` (type, [§4.2](#42-scale)). Each is marked "landing only"
in `tokens.css`. (`--pv-s-96` and `--pv-s-128` joined the token file at the same
time and left it when the sections became one-screen cards, which no longer
space themselves apart.)

**L3 · The intro is scroll-driven.** *(accepted)*
The intro (the valley, the orb rising, the headline) moves with scroll position:
each frame is a pure function of how far the visitor has scrolled, eased toward
it. It has no duration, so the 420ms cap does not apply, and it is the one
surface exempt from "a calm surface does not get scroll animation". Under
`prefers-reduced-motion: reduce`, and on phones, it opens on its last frame, the
hero, and does not move.

---

## Reference implementation

`src/pages/dashboard/` is the worked example of everything above, on real data:
the app frame (ink sidebar, top bar) at the app density, the seven-step scale, both grounds, all six states,
all three unhappy paths, a sidebar that becomes a drawer under 1024px, and the motion
rules. `src/shared-components/ui/` is the primitive set it composes. The demo at
`src/pages/demo-dashboard/` now uses the same primitives and stylesheet; read it
for the Conversations and Access views only.

## Amendments for the visitor's page (2026-12-22)

Accepted with the owner's "Yes, build it"; the decision is
`docs/decisions/2026-12-22-visitor-orb.md`. They apply to `src/pages/public-profile/`
and nowhere else.

**V1 · Set in Newsreader.** The page is the landing's world, so all of it but the
fine print is `--pv-font-serif`, in 300 at display sizes (`--pv-weight-light`).
`useSerif` loads it there and on the landing only.

**V2 · Type by length, places by share of the screen.** A place is composed, not
scrolled. Names and figures are sized from their length (`--pv-chars`), and insets
are in `vh`/`vw`. Gaps inside a place still come from the spacing tokens.

**V3 · Light, not hover.** What the orb or a mouse is over carries `data-over`,
set by `lib/orbEngine.ts`; `:hover` sticks after a tap.

**V4 · The light is the scenery's.** (2026-12-25) Information on the visitor's page is at full brightness
wherever the orb is: no veil, no fading by distance, no shadow behind words. Only what is being told changes, to citron.

## Amendments for the owner's screens (2026-12-22)

Rules for the dashboard, from [`decisions/2026-12-22-knowledge-as-questions.md`](decisions/2026-12-22-knowledge-as-questions.md).

**O1 · One ink band.** A Knowledge section opens with one ink plane holding the
visitor's question and what the agent knows. It is the only one on a page, and
nothing else in the content goes on ink except the import prompt.

**O2 · Entries are drawn as what they are.** `.pv-entries` has three layouts:
`cards`, `rows` and `story` (dated). Stand-ins for missing pictures are neutral,
never violet: violet stays for focus, selection and progress.

**O3 · Cards for choices that need explaining.** `OptionCards` when each option
needs a line; `Segmented` when the labels say it all.

## Change log

| Date | Change |
| --- | --- |
| 2026-09-05 | First version. Extracted from the 2026-08-23 decision doc, the demo dashboard build, and measured contrast across the palette. |
| 2026-09-05 | Design promoted into the product (decision 2026-09-05): one token source at `src/styles/tokens.css` with the `pv-` prefix, primitives in `shared-components/ui`, amendments A1–A4 accepted, debt list rewritten, verification greps repointed at the product. |
| 2026-09-27 | Full-screen layouts (decision `2026-09-27-full-screen-layouts.md`): `SplitShell` for auth and onboarding, the public page's two panes, status pages with a way out, 1600px content above 1440px; §11 table added. Plan §15 pointing: `.pv-focus`, the hotspot ring and `--pv-hs-*` runtime variables. |
| 2026-12-06 | UI v2 Phase 0 (`docs/plan/ui-v2`): two densities through role tokens (§4.4), Inter for app UI text (§4.1), four button tiers and the `danger` modifier, `Tag`, the table spec (§10.1), §6 pill narrowed to round things, new §16 greps. |
| 2026-12-06 | UI v2 Phase 1: the animated ground, the rail and the stage card are gone; the owner's screens use `AppShell` (ink sidebar, top bar, drawer under 1024px). §3.2, §8.2, §11 and §12 updated; the app density keeps touch-sized controls under `(pointer: coarse)`. |
| 2026-12-08 | Landing v1 (launch 1.6): amendments L1–L3 (Newsreader for landing headlines, landing-only tokens, the scroll-driven intro); the old landing sequence's exceptions removed from §2.3, §12, §16 and §17. |
| 2026-12-22 | The visitor's page is the valley at night (decision `2026-12-22-visitor-orb.md`): amendments V1–V3; the two-pane public page of 2026-09-27 and its tokens removed. |
| 2026-12-22 | Knowledge as questions, workspace pages in the sidebar (decision `2026-12-22-knowledge-as-questions.md`): amendments O1–O3; sidebar 232px; the subnav and its token removed. |
| 2026-12-25 | Visitors are guided or explore; topics in one bar at the top; amendment V4 (decision `2026-12-25-the-agent-leads.md`). |
