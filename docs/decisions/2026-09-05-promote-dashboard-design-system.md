# Promote the demo dashboard design into the product

- Status: accepted
- Date: 2026-09-05
- Scope: `portvilla-LE/portvilla-LE` — dashboard, onboarding, auth, public profile, shared UI
- Supersedes in part: [`2026-08-23-warm-voice-first-design-system.md`](2026-08-23-warm-voice-first-design-system.md) (token source, radius ladder, meta text colour, ink ground)
- Companion: [`../design.md`](../design.md)

## Context

`/demo/dashboard` was built as a sign-off artifact: a redesign of the dashboard
on a black animated ground, one paper "stage" card, a collapsible rail, a
three-tier token file and a set of presentational primitives that already ship
all six interaction states and all three unhappy paths. The team has signed it
off. It now has to become the product, and the production code it replaces
carries the debt that `design.md` §17 lists: three token sources, ~330 inline
`style={{}}` sites, a 1,100-line stylesheet, and page-level folders that hold
hooks, contexts and helpers at their root.

The review of `src/pages/dashboard` also found the same defaults repeated across
modules: a `makeEmpty()` factory for every DTO written twice (onboarding step and
dashboard section), option label maps written twice, `formatDuration` written
twice with different output, and a `saving`/`submit` state machine copied into
ten edit forms.

## Decision

1. **One token source.** The demo's `tokens.css` becomes `src/styles/tokens.css`
   on `:root`, prefix `--pv-`. `tailwind.config.ts` reads every colour, type
   step, radius and shadow from those variables. `shared-components/theme/*`
   (the React style-object mirror) is deleted once no consumer remains.
2. **One primitive set.** The demo's primitives move to `src/shared-components/ui`,
   one component per file, `pv-` classes, styled in `ui.css` from tokens only.
   Pages compose primitives; no page carries a colour, radius, size or shadow.
3. **The dashboard shell is the demo shell.** Black ground with the sand field,
   rail on the ground, one stage card. Routes are unchanged
   (`/dashboard/overview`, `/dashboard/knowledge/:section`, `/dashboard/configuration`).
   Real data replaces `useMockResource` at the view level; every view ships
   loading, empty and error states.
4. **Paper ground everywhere else.** Onboarding, auth and the public profile keep
   the paper ground (design.md §3.2, A4) and adopt the same tokens and primitives.
   The 3D landing at `/` stays untouched, as the 2026-08-23 decision states.
5. **Module layout.** A feature folder holds `components/`, `views/` or `steps/`,
   `hooks/`, `lib/` and its own stylesheet. Nothing but the entry component and
   the stylesheet sits at a feature's root. A helper used by more than one
   feature lives in `src/lib/<domain>/`; a hook used by more than one feature in
   `src/hooks/`.
6. **Amendments A1–A4 in `design.md` are accepted** by this decision: `ink/45` is
   non-text, the mono meta step is 12px, the radius ladder gains 4/8/12px, and
   the ink ground is a named second ground.

## Principle audit

| Principle | Where it was failing | What this decision does |
| --- | --- | --- |
| DRY | Three token sources; DTO factories, option maps, formatters, save state and label/input chrome each written 2–10 times | One token source; `src/lib/profile/entryFactories.ts`, `src/lib/profile/options.ts`, `src/lib/format`, `useSectionForm`, `Field` |
| KISS | Inline styles silently outranking the stylesheet; a card hover rule needing `!important` | Classes only; static values never in `style={{}}`; no `!important` |
| YAGNI | `useNavigation`, `ROUTE_GROUPS`, `isPublicRoute` with zero callers; `Surface`/`Badge`/`FormNotice` duplicating `Panel`/eyebrow/`Notice`; a second toast implementation in the demo | Deleted or folded into one primitive |
| SRP | `primitives.tsx` (540 lines, 20 components); `ProfileHero` doing sharing, visibility editing and identity display; `mockData.ts` holding data *and* formatters | One component per file; `AgentLinkPanel` + `VisibilityPanel`; formatters in `src/lib/format` |
| OCP / DIP | Views reading `useMockResource` directly; sections computing entity copy inline | Views depend on the `{ data, isLoading, isError, refetch }` query shape; entity copy comes from one `entityCopy()` |
| ISP | `SectionProps` passing the whole profile to every editor | Kept — each section reads one slice; splitting further would cost more props than it saves |

**Creational patterns, applied where they fit:**

| Pattern | Where | Why here and not elsewhere |
| --- | --- | --- |
| Singleton | `apiClient` / `authClient` (existing), `store`, `queryClient` | One transport, one store. ES modules are singletons by construction; a class with `getInstance()` would add ceremony and nothing else |
| Factory | `entryFactories.ts` (`emptyWork(entityType)`, `emptyTimelineEntry(entityType)`, …), `buildNavItems(profile, completeness)`, `knowledgeSections(profile, completeness)` | Defaults depend on entity type and must agree between onboarding and dashboard |
| Builder | Not adopted | Every payload here is a flat DTO built in one expression; a fluent builder would be a second way to write an object literal |
| Abstract factory | Not adopted | There is one product family (one design system, one API). A second one would be the trigger |

## What was cut (YAGNI)

| Cut | Reason |
| --- | --- |
| Persisting the rail's collapsed state | The demo did not; nobody asked; a `useState` is enough until someone does |
| A separate `tokens.ts` for React style objects | Its only reason to exist was inline styles, which this decision removes |
| A generic "overlay host" element | Portalling to `document.body` with `position: fixed` gives identical geometry with one positioning mode instead of two |
| A second toast primitive | The app already has `ToastProvider`; it is restyled instead |
| Dead route helpers (`useNavigation`, `ROUTE_GROUPS`, `isPublicRoute`, `isAuthRoute`) | Zero callers |
| Class-based Singleton/Builder wrappers | See the pattern table — they would exist to satisfy a checklist, not a need |
| Deleting `/demo/dashboard` | The Conversations and Access views specify features the API does not have yet; the demo is retargeted onto the shared primitives so it costs no duplication, and can be deleted the day those features ship |

## Consequences

- `src/shared-components/theme/` and every `styles.ts` under `pages/` are removed.
- `src/index.css` shrinks to the font import, the Tailwind directives and the
  landing page's animation vocabulary; product CSS lives beside its feature.
- `Button` variants become `default | primary | ghost | danger` with sizes
  `md | lg`; the implicit `primary` default is gone, so every primary action is
  explicit — which is also how the accent budget in `design.md` §3.4 gets enforced.
- `AuthRoute` redirected authenticated users to a path that does not exist
  (`/dashboard/contracts/overview`); it now redirects to `/dashboard`.

## Execution

Phases are small enough to read in one sitting and each ends in a state where
`npm run build` passes and no route presents two visual themes at once.

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Foundation: tokens, base styles, primitives, `lib/` modules, Tailwind reads tokens | done |
| 2 | Dashboard shell: ground, rail, stage, dirty guard, folder layout | done |
| 3 | Overview view on real data | done |
| 4 | Knowledge view: section nav, editors, list/chip inputs, display previews | done |
| 5 | Configuration view: visibility, agent link, persona, content AI | done |
| 6 | Onboarding on tokens and primitives | done |
| 7 | Auth and public profile on tokens and primitives | done |
| 8 | Demo retargeted onto shared primitives; theme mirror and dead CSS removed; docs | done |

### Phase 1 — Foundation
- **Changes:** `src/styles/tokens.css`, `src/styles/base.css`, `src/shared-components/ui/*` + `ui.css`, `src/lib/ui/cx.ts`, `src/lib/format/`, `src/lib/profile/`, `src/hooks/useDialog.ts`, `tailwind.config.ts`, `ToastContainer`.
- **Done when:** build passes; auth pages render on the new tokens; the token cross-check in `design.md` §16 is clean.
- **Watch for:** Tailwind `<alpha-value>` only works with the `rgb(var(--x-rgb) / <alpha-value>)` form; `@import` order — token files are imported from `main.tsx`, not from CSS.

### Phase 2 — Dashboard shell
- **Changes:** `DashboardLayout`, `components/Rail.tsx`, `components/SandField.tsx`, `components/DirtyGuard.tsx` (on `Modal`), `hooks/`, `lib/`, `dashboard.css`.
- **Done when:** the three routes render inside the stage; collapse works; Escape and focus return work on the discard dialog.
- **Watch for:** `min-height: 0` on the stage or it will not scroll; the rail marker measures `aria-current`.

### Phase 3 — Overview
- **Changes:** `views/OverviewView.tsx`, `components/SetupCard.tsx`, `components/AgentCard.tsx`, `components/ActivityPanel.tsx`.
- **Done when:** headline numbers are computed from the activity rows; loading skeletons are content-shaped; the activity error is inline with a working retry.

### Phase 4 — Knowledge
- **Changes:** `views/KnowledgeView.tsx`, `components/KnowledgeSectionNav.tsx`, `components/EditableSection.tsx`, `components/display.tsx`, every `sections/*`, `hooks/useSectionForm.ts`, `RepeatableList`, `ChipInput`, `DisplayPreviews`.
- **Done when:** no `style={{}}` remains under `pages/dashboard` except the two dynamic ones (marker transform, meter scale).

### Phase 5 — Configuration
- **Changes:** `views/ConfigurationView.tsx`, `components/VisibilityPanel.tsx`, `components/AgentLinkPanel.tsx`, `sections/AgentConfigSection.tsx`.

### Phase 6 — Onboarding
- **Changes:** `OnboardingPage`, `components/*`, `steps/*`, `onboarding.css`; `styles.ts` deleted.

### Phase 7 — Auth and public profile
- **Changes:** `AuthShell`, auth pages (variant names, legal spacing), `PublicProfilePage`, `VoiceStage`, `slides/*`, `public-profile.css`; `slides/styles.ts` deleted.

### Phase 8 — Consolidation
- **Changes:** demo views import from `@shared-components/ui`; demo-local copies deleted; `shared-components/theme` deleted; `index.css` reduced; `design.md` updated (token prefix, amendments folded in, debt list).
- **Done when:** `grep -rn "style={{" src --include='*.tsx'` outside `src/components` (landing) lists only dynamic values; the §16 greps pass.
