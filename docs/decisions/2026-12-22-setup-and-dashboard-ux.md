# Setup and dashboard: make them operable

**Status:** built on `feat/ui-v2-setup-dashboard` (2026-12-22), not merged · **Builds on:** UI v2 phases 0–1 · **Changed by:** `2026-12-22-knowledge-as-questions.md` (decisions 4 and 5: how lists look, where the pages are listed)

## Problem

Owners lost work. Every dashboard section had its own Edit / Save / Cancel, so an
edit in one was dropped by touching another; rows missing a field vanished on
Save without a word; deletes had no undo. In setup, Skip and Finish threw away
what had just been typed, disabled buttons never said why, and there was no way
back to an earlier step except one at a time.

## Decisions

1. **The dashboard saves as you type.** One queue (`useAutosave`) merges edits
   over the profile, sends them after a pause, keeps them on failure and says
   which it is beside the page title. There is no Save button.
2. **What cannot be saved is never dropped.** An unfinished entry stays open,
   says what it needs, and leaving asks first, naming it.
3. **Destructive actions offer Undo** in a toast instead of asking permission.
   The one confirm left is for work that cannot be recovered: an unaccepted draft.
4. **One list editor.** `CollectionEditor` (table + side panel) edits all nine
   list sections. A section file is only columns, fields and rules.
5. **Every section and every settings group has an address**, in a visible list.
   "More" and the hidden voice settings are gone.
6. **Setup keeps one draft, live.** Steps read `flow.data` and write
   `flow.patch`; no step holds a copy. Each step has a URL, so browser Back works.
7. **Continue is never disabled.** Pressing it says what is missing. An empty
   optional step says "Skip for now"; a filled one cannot be skipped past.
8. **The address is fixed after creation**, because the API has no rename.
9. **Drafts belong to an account** and never hold the access password.
10. **One Undo at a time**, withdrawn when the same section is edited again: it
    holds the old value, so pressing it later would undo the newer edit too.
    A change that needs several requests to put back uses `offerUndo`.
11. **An open entry is found by its key**, never by row number: an Undo shifts
    rows, and a finished upload must land on the entry it was chosen for.
12. **Copy says what the backend really does.** Email and phone never reach
    visitors; a password-protected page has no voice calls; a private one opens
    for nobody.

## Contract for screens

- Dashboard: `useDashboard()` → `profile` (already includes unsent edits), `save`,
  `saveWithUndo`, `commit`. Controls are controlled by `profile`. Settings save on
  change; text saves as typed. A required text field keeps its last good value
  on the server while it is blank and says so under the field.
- Setup: `StepForm` + `StepHeader` + fields + `StepActions`. Rules live in
  `lib/stepRules.ts`, payloads in `lib/payloads.ts`.
- Rules for an entry live once, in `src/lib/profile/validation.ts`; its fields
  live once, in `src/shared-components/profile-fields/`, when both areas use them.

## Cuts

| Cut | Why |
|---|---|
| Drag to reorder | Up/down buttons work with a keyboard and on touch; add when lists are long |
| Search inside Knowledge | At most a dozen pages, tens of entries |
| Renaming the address | No API |
| Unanswered questions, minutes, sources, QR, tracked links | No API: never shown as samples |
