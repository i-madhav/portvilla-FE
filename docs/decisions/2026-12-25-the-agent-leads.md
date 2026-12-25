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
5. **Holding the orb always works.** It stops the tour, the question is answered, and after six quiet seconds the
   tour goes on. Ending the call ends the tour.
6. **Listening needs no microphone.** The browser asks for it at the first hold, not when a tour starts.
7. **No call, same tour.** A refusal is explained in one line and the tour carries on in captions. So does a locked
   page, or an agent from before 0014.

## Cost

A tour is a call: about 100 seconds for six topics, near $0.08. It starts only on a press, and the limits already
in place bound it: five minutes a visitor a day, the owner's monthly minutes, the platform's daily ceiling.

## Cuts

| Cut | Why |
|---|---|
| An owner setting for which way a visit starts | The visitor is asked. It needs a new field in the API; add it if owners ask |
| Lights round the orb, and light by nearness | Both were what made it hard to use |
