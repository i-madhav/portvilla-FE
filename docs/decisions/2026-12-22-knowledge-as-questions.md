# Knowledge as questions, pages in the sidebar, and filling it from code

**Status:** built on `feat/knowledge-and-agent-ui` (2026-12-22), not merged · **Builds on:** `2026-12-22-setup-and-dashboard-ux.md`, whose saving, undo and unfinished-entry rules all stand

## Problem

Knowledge was eleven tables of name, type and date. Nothing said what the
writing was for, nothing answered back, and an owner's best work looked like a
row in a spreadsheet. Agent settings sat in a narrow card beside a second menu.

## Decisions

1. **One menu.** A workspace's pages are listed under it in the sidebar. The
   chevron opens a workspace without leaving the page. `SubNav` is gone.
2. **A section is a question.** Each opens with what a visitor will ask, in the
   owner's own name, and what the agent has to answer it with, updating as they
   type. `/dashboard/knowledge` is all of them, answered and not.
3. **It never claims to quote the agent.** A model words each answer, so the page
   says "Your agent knows" and shows the owner's own words (`visitorQuestions.ts`).
4. **One table of checks** (`knowledgeChecks.ts`) decides what is missing. The
   sidebar badge and setup checklist count only the *essential* ones; the rest
   are suggestions, shown once, on the page they concern.
5. **An entry looks like the thing it is**: a quote, a price, a number, a dated
   line. `CollectionEditor` takes `layout` and `renderEntry` instead of columns.
   Order and delete live in the entry's panel, both with Undo.
6. **The panel is a column at the screen's edge**, so the question and its answer
   stay in view while an entry is typed. Under 1200px it is the drawer.
7. **Choices show what every option does**, side by side (`OptionCards`), instead
   of explaining only the one already chosen.
8. **Access shows the real page**, live, at a phone's size, as a visitor gets it
   now. It is the page itself in a frame, never a drawing of it.
9. **Filling from code happens on the owner's machine.** We give a prompt; their
   own assistant reads the project and writes `portvilla.json`; they bring it
   back. Their code never reaches us and there is no backend work.

## The import, in rules

- `import/prompt.ts` and `import/read.ts` name the same fields: change them together.
- Only named fields get through, each checked for its kind and by the same
  `*Problems` rules as the editors. Anything left out is listed with the reason.
- Text that looks like a key or password is refused. So are links to localhost
  or a private network. Knowledge is public the moment it is saved.
- It adds and never removes. Same name means the same entry: keys, pictures and
  the owner's own type, category and flags stay.
- New things start ticked. Changes to what the owner wrote start unticked.
- One save, one Undo.

## Cuts

| Cut | Why |
|---|---|
| Us reading the repository | Needs access to private code; their assistant already has it |
| Pictures from code | The API accepts uploaded images only |
| Fixing a left-out entry inside the review | Add it by hand, or fix the file and open it again |
| Scores, streaks, badges | The question being answered is the reward |
