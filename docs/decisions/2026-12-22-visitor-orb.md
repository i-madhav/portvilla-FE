# The visitor's page: the orb is the light

**Status:** built on `feat/visitor-orb` (stacked on `feat/ui-v2-setup-dashboard`), not merged.
**Plan and what the owner said:** `docs/plan/visitor-page/plan.md` in the docs folder.
**Changed by:** `2026-12-25-the-agent-leads.md` (who leads, where the topics are, how things are lit, and no more holding to talk).
**Replaces:** the two-pane public page of `2026-09-27-full-screen-layouts.md`.

## Problem

Half the page was the owner's profile as text, beside a disc, three paragraphs and a Talk button.
Nobody was there, there was nothing left to ask, and the only way to get anything was a paid call.

## Decisions

1. **The landing's valley at night, and its orb the only light.** One object, three gestures: drag it
   to something and that opens; hold it and talk; do nothing and it leads.
2. **No text box, ever** (the owner's words). The password page keeps its field: that is a lock.
3. **Places, not slides.** `lib/places.ts` turns the public profile into a few places. A place has the
   id of the slide the agent would show, and its spots are that slide's focus keys, so the visitor's
   hand and the agent's voice open the same thing. The wire protocol did not change.
4. **Looking round needs no call.** Nothing is dialled until the first hold. The microphone is asked
   for before the call is made, is open only while the orb is held, and is released, not muted.
5. **The visitor always wins.** Every tap, drag, hold or key starts a new run, and whatever the orb was
   doing stops. Taking the orb stops the telling, so nothing moves under a hand.
6. **An unused call is hung up:** after 30 quiet seconds, or on leaving the tab. One hold lasts at most
   25 seconds.
7. **Setting the orb down presses a real button or link.** Click, key and drop are one path, so the
   keyboard does everything: Enter, Space to talk, Tab, Escape.
8. **It says only what is true.** Captions before a call are the owner's own words, silent: the orb
   stirs but does not pretend to speak. A figure is drawn as ten lights only when it is exactly tenths.

## How it is put together

| File | Holds |
|---|---|
| `lib/orbEngine.ts` | Every frame: the spring, the light, the gestures. Nothing here goes through React |
| `lib/orbLayout.ts` | Where the lights and the orb sit. Pure |
| `lib/places.ts`, `places/` | A profile as places, and one view per kind |
| `hooks/useVisit.ts` | What is open, what is said, who is leading |
| `hooks/useHeldVoice.ts` | The call: hold, release, wake, hang up, and why not |
| `src/lib/valley/`, `src/lib/orb/` | The painted layers and the orb, shared with the landing |

## Cuts

| Cut | Why |
|---|---|
| A voice for the places | Needs audio recorded when an owner publishes (plan, step 5). Until then they are captions |
| The places an owner writes and orders | Needs a generation pass (step 4). Today's sections make good ones |
| Showing the agent's older slide layouts to visitors | Two looks for one thing. They remain in the dashboard's preview until it shows places |
| Turnstile before a call | Needs the owner's Cloudflare keys. The per-visitor allowance bounds the cost without it |

## Not checked

No live call: the agent was stood in for by a fake with the same interface. Chromium, WebKit and
Firefox on a Mac; no real phone and no screen reader.
