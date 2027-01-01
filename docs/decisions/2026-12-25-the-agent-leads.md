# The visitor's page: be guided, or explore

**Status:** built 2026-12-25 on `feat/agent-leads`, not merged. Needs the agent branch of the same name for the voice.
**Changes:** `2026-12-22-visitor-orb.md`, decisions 1, 4 and 5, and how things are lit. No text box, ever, still stands.

## Problem

The owner's words: the visitor "needs to pull all the particular topics", and there is "too much shadow on the
information". Topics were lights scattered round the orb, each opened by hand and told in silent captions.
Everything was dimmed except what the orb was near, so most of what an owner wrote was hard to read.

## Decisions

1. **The visitor chooses how to go round.** *Guide me*: the agent opens each topic and talks about it, then moves
   on. *I'll explore*: nothing moves until they move it. Asked once on arriving, changed any time at the top.
   Pressing the orb on arrival is Guide me.
2. **Everything to steer with is one bar at the top:** who leads, every topic, and ending the call.
3. **The light is the valley's, never the information's.** Text and pictures are at full brightness wherever the
   orb is. No veil on pictures, no fading by distance, no shadow behind words, and the valley is even while
   something is being read. What is being told turns citron; that is the only difference.
4. **The page leads, the agent tells** (agent decision 0014). `useVisit` picks the next topic and asks for it with
   `tell`, which resolves when it has been said. In a call, a topic or one thing in it is told aloud whoever leads.
5. **A call is a conversation.** The microphone is open for all of it, and speaking interrupts: the agent stops,
   answers, and once both have been quiet for six seconds a guided visit goes on. There is a mute button. Pressing the
   orb starts a call when there is none, and quiets the agent when there is.
6. **The browser is asked for the microphone when a call starts.** Someone who came to talk and says no is not put
   through, so it costs nothing. Someone who asked to be guided is not kept waiting: they can listen without one.
7. **No call, same tour.** A refusal is explained in one line and the tour carries on in captions. So does a locked
   page, or an agent from before 0014.

## Hold-to-talk is gone

It came in on 2026-12-22 (`2026-12-22-visitor-orb.md`, decisions 1 and 4) to bound cost and abuse: the microphone was
open only while the orb was held. The owner found the result on the first real use: talk while the agent is talking
and it does not hear you. The daily and monthly limits bound the cost without it, and a quiet call still hangs up
after 30 seconds. The agent keeps its side of it (`push_to_talk.py`) until no live page uses it.

## Cost

A tour is a call: about 100 seconds for six topics, near $0.08. It starts only on a press, and the limits already
in place bound it: five minutes a visitor a day, the owner's monthly minutes, the platform's daily ceiling.

## Cuts

| Cut | Why |
|---|---|
| An owner setting for which way a visit starts | The visitor is asked. It needs a new field in the API; add it if owners ask |
| Lights round the orb, and light by nearness | Both were what made it hard to use |
