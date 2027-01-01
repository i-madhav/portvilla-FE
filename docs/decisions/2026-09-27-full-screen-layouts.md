# Full-screen layouts and the 2026-09-27 UX audit

> The public page's two panes were replaced on 2026-12-22 by `2026-12-22-visitor-orb.md`. The rest stands.

**Status:** Accepted and implemented — 2026-09-27.
**Scope:** FE only (`portvilla-LE`). Screens before/after: `/Volumes/Seagate/portvilla/docs/ux/audit-before/` and
`…/audit-after/` (each file is `<route>-<width>.png`).

## Context

The owner's report: "a lot of screens do not take the whole screen, they sit in the centre, which looks bad, and
there are many UX issues." We rendered every route at 1440, 1920 and 390 px against a real API and audited them.

Findings are separated as the audit brief asks: **F** = observed on the rendered screen, **I** = inference,
**R** = recommendation (all R's marked ✅ shipped in this change).

## Task & User

- **Primary tasks:** a *visitor* starts a voice conversation on `/:username` and watches the slides the agent
  shows; an *owner* signs up, sets up the agent, then keeps knowledge current in the dashboard.
- **Users & context:** visitors arrive cold from a shared link, often on a phone, and have zero product
  knowledge. They face a microphone button, which is a high-anxiety action. Owners are on a laptop or desktop,
  mid-setup, and moderately motivated.

## Flow walkthrough

1. **Visitor opens `/:username` (1440/1920):** a 736 px column centred on a blank canvas, with more than half the
   screen empty. **F** The "Talk to Alex" dock sits at the *bottom* of the column, below every card. **F** At 1920
   the dock covers the "Get in touch" buttons.
2. **Visitor on a phone (390):** the sticky dock is translucent, so the journey entries read *through* it (**F**).
   **F** The only affordance is the button. **I** Nothing tells the visitor what to ask, so many freeze at the mic.
3. **Visitor hits a dead link:** "Nothing here" with no brand, no link, no action. **F** A dead end.
4. **Owner signs in / up (1440):** a 448 px card in an empty field, with the brand far away in the corner. **F**
5. **Owner onboards (1920):** a 672 px card in the centre. **F** "AGENT SETUP · 01 OF 04" in the header *and*
   "Step 1 of 4 · Agent link" in the card say the same thing twice. **F** The whole route (how many steps, what
   they are) is invisible until you are in it.
6. **Owner lands on Overview (6/7 done):** six struck-through rows dominate the setup card. The one open step is
   row 4 of 7. **F**
7. **Owner opens Knowledge → any tab:** the section is named three times: the tab, an h2 with a description, and
   the card title with a second description. **F**
8. **Owner on a 1920 display:** the dashboard view is capped at 1320 px inside a 1596 px stage, which leaves
   ~190 px gutters. **F**

## Issues (ranked)

**[P1] The visitor's primary action is buried and the page wastes the screen**
- Element: `PublicProfilePage` → `.pv-profile-col` (736 px) + `.pv-voice-dock` at the end of the column.
- Problem: on desktop the talk CTA and the slide stage are at the bottom of a narrow column. Slides the agent
  shows render 736 px wide in a 1440–1920 px viewport, and the dock overlays content.
- Heuristic: Fitts's law (primary target far and small); visibility of system status (the stage is where the
  agent "points", so it must be in view); minimalist design (60 % dead canvas).
- Fix ✅: two panes at ≥1024 px. The reading column is 340–440 px. The agent's stage takes the remaining width,
  `position: sticky` at full viewport height. The idle stage is an invitation: presence disc, "Ask {agent} about
  {owner}", one sentence on what happens, the primary button, the mic disclosure. A top bar holds the brand and
  "Create your own agent".
- Why it matters: the conversation *is* the product; the CTA is now above the fold beside the content, and every
  slide renders at the stage's width (~900 px at 1440) instead of 736.

**[P1] The phone dock is translucent and covers content**
- Element: `.pv-voice-dock` (Panel background `--pv-surface` = white/84).
- Problem: text under the dock reads through it, which fails legibility. **I** It fails WCAG contrast for the
  text on top wherever the two overlap.
- Heuristic: WCAG 1.4.3 contrast; aesthetic/minimalist design.
- Fix ✅: `.pv-profile-stage` on phones is opaque (`--pv-canvas`, hairline top rule, `--pv-surface-raised` panel)
  and compact (button + one line; the intro and prompts are hidden < 1024 px).

**[P1] Dead-end status pages**
- Element: `Centered` in `PublicProfilePage` (not found / error).
- Problem: no brand and no way out; the error page offers no retry.
- Heuristic: user control & freedom; help users recover from errors.
- Fix ✅: `StatusPage` has the brand top-left, a specific message, and exactly one action: "Create your own agent"
  on not-found, "Try again" on error. The password gate gets the brand too.

**[P2] Visitors don't know what to ask**
- Element: the idle voice panel.
- Problem: a blank mic prompt makes people recall a question from nothing.
- Heuristic: recognition over recall; help and documentation in context.
- Fix ✅: "Try asking" shows three prompts derived from the saved profile (`lib/askPrompts.ts`): the first work,
  the first capability, a second work, and "How can I get in touch?" when links exist. Each names something
  saved, so the agent can always answer it.

**[P2] Auth and onboarding float in empty space; onboarding hides its route**
- Element: `AuthShell` (`.pv-auth`, 448 px card), `OnboardingPage` (672 px card + duplicate step eyebrow).
- Problem: no context beside the form, and the counter is duplicated. The number and names of the steps are
  unknown up front.
- Heuristic: Jakob's law (split sign-in/setup screens are the norm in B2B SaaS); visibility of status; Miller
  (the route as a visible list, not something to remember).
- Fix ✅: the `SplitShell` primitive. At ≥1024 px an ink panel (≥ 400 px / 36 %, the dashboard's drifting violet)
  holds the brand plus context: on auth, the three promises; on onboarding, the step route (done ✓ / current /
  next) and "saved on this device as you go". The paper pane holds the form, **kept at its reading width**
  (see "Best practice that does not apply" below). The duplicate header counter is gone, and at ≥1024 px the
  in-card counter and bar hide (the route shows it) while Back stays.

**[P2] The setup checklist buries the one open step**
- Element: `SetupCard`.
- Problem: at 6/7, six struck-through rows are the loudest thing on the card.
- Heuristic: minimalist design; Hick's law (fewer rows, faster decision).
- Fix ✅: only open steps are listed. "Show N completed steps" is a toggle (`aria-expanded`); numbering keeps each
  step's original position. When everything is done, one line says so.

**[P3] The Knowledge section is named three times**
- Element: `KnowledgeView` h2 + description above each card.
- Heuristic: minimalist design.
- Fix ✅: the h2 is visually hidden (`pv-sr`), so assistive tech still gets the section's name. The now-unused
  `KnowledgeSection.description` field is removed.

**[P3] The dashboard doesn't use wide screens**
- Element: `--pv-view-wide: 1320px`.
- Fix ✅: 1600 px above 1440 px. Prose keeps its measure (`--pv-measure-*`), so only grids and panels widen.

## Best practice that does **not** apply here

"Fill the whole screen" does not mean stretching forms. A 1400 px-wide text input has an eye-travel cost of
more than 120 characters per line, and label-to-field distance becomes a scanning task. So the *screen* is
filled by the shell (ink context panel + paper task pane), while form columns keep `--pv-auth` /
`--pv-onboarding`. The same holds for the public reading column: it stays at a reading width, and the stage
takes the rest.

## Decision

As in the fixes above. Structure:

| Piece | Where | Why there |
|---|---|---|
| `SplitShell` | `shared-components/ui/SplitShell.tsx` + `ui.css` | Two features use it (auth, onboarding): a primitive, not a copy |
| `AuthShell` | now composes `SplitShell`; API unchanged | No call site changed (six auth pages) |
| `SetupAside` | `pages/onboarding/components/` | Onboarding-only content for the shell's panel |
| `ProfileFrame`, `StatusPage` | inside `PublicProfilePage.tsx` | One page's furniture; not reused |
| `askPrompts` | `pages/public-profile/lib/` | Pure, one feature |
| Layout tokens | `--pv-split-aside`, `--pv-profile-info(-min)`, `--pv-view-wide: 1600px` | One token source |

The `/demo/slides` specimen got its own `.dx-specimen` column, since it used to borrow the public page's
removed `.pv-profile-col`.

## Principle audit — cuts

| Considered | Cut because |
|---|---|
| Clickable "Try asking" chips that send text to the agent | The public page has no text lane wired; a chip that looks like a button and does nothing is worse than a list. Revisit with roadmap 1e (`visitor-command`) |
| Moving `SandField` into `shared-components` for the split panel | Two drifting radial fields in CSS (reusing `pv-orbit-a/b`) give the same ground without grain layers or a component move |
| A horizontal "row" compact dock on phones | The stacked button + one line is already compact, and one layout is less to test (KISS) |
| Shrinking the dashboard `PageHead` display type | Part of the signed-off wireframe; the owner decides that, not an audit |
| Centring the onboarding form vertically at every size | `align-content: safe center` does it only when the form fits; a tall step starts at the top |

## Consequences

- Tokens removed: the four auth-aurora tokens, `--pv-citron-40` and `--pv-s-96`. They became unused, and the
  design guide's §16 check requires "defined but unused" to be empty.
- Classes removed: `.pv-auth`, `.pv-auth-brand`, `.pv-onboarding`, `.pv-onboarding-head`, `.pv-profile-col`,
  `.pv-voice-dock`. No e2e script under `docs/plan/` used them (grepped).

## Verification (2026-09-27)

- `npx tsc -b`, `npm run build` → clean. `npx eslint` on every touched folder → clean.
- Design guide §16 greps → clean. The token cross-check leaves only the documented runtime variables, now
  including `--pv-hs-*`.
- Screenshots of every route at 1920 / 1440 / 390 (`docs/ux/audit-after/`, script
  `/tmp/pv-phase5/ux-shots.mjs`): `overflowX=0` on every route and width. The phone dock is opaque and compact.
- Still owed: a real device pass on iOS Safari for the sticky stage under the dynamic toolbar (only Chromium was
  run here), and the Phase 9 three-engine audit script re-run against the new shells.
