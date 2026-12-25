import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import type { PublicProfileDto } from '@typings/profileApi';
import { createOrbEngine, type OrbEngine, type OrbVoice } from '../lib/orbEngine';
import { watchPoint, type Point, type VisitMode } from '../lib/orbLayout';
import { buildPortfolio, placeForSlide, type Place } from '../lib/places';
import { GOODBYE, LISTENING, LOCKED, THE_END, WAKING, greeting, nowSaying, troubleLine } from '../lib/script';
import { useHeldVoice } from './useHeldVoice';

export interface Caption {
  text: string;
  /** `visitor` is what the agent heard; `aside` is quiet help, not speech. */
  who: 'orb' | 'visitor' | 'aside';
}

export interface VisitRefs {
  root: RefObject<HTMLDivElement>;
  valley: RefObject<HTMLCanvasElement>;
  orb: RefObject<HTMLCanvasElement>;
  handle: RefObject<HTMLButtonElement>;
}

/** Before the orb leads on by itself, after different kinds of quiet. */
const LEAD_MS = { greeted: 1200, told: 2600, aloud: 350, asked: 6000, home: 6000 } as const;
/** While the agent talks about pictures or a road, the orb moves along them. */
const STROLL_MS = 3400;
/** Time to read a caption: a beat, then so much a character. */
const READ = { base: 1100, perChar: 52, least: 1900 } as const;
/** Each place seen brings the light up a little. */
const DAWN_PER_PLACE = 0.055;
const DAWN = 0.92;
/** The place is on screen before the orb moves through it. */
const SETTLE_MS = 620;

const pause = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
const readingTime = (text: string) => Math.max(READ.least, READ.base + text.length * READ.perChar);

/** Where the orb sits beside a spot: on it, or at its edge so its words stay readable. */
function besideSpot(el: HTMLElement, radius: number, width: number): Point {
  const box = el.getBoundingClientRect();
  const middle = box.top + box.height / 2;
  switch (el.dataset.beside) {
    case 'on': return { x: box.left + box.width / 2, y: middle };
    case 'above': {
      // On a second row, above is on top of someone else's words; below them all is clear.
      const rows = el.closest('ul')?.getBoundingClientRect();
      if (rows && box.top - rows.top > radius) return { x: box.left + box.width / 2, y: rows.bottom + radius * 1.2 };
      // On the first, the only words above are the title's.
      const title = el.closest('ul')?.previousElementSibling?.firstChild;
      const range = document.createRange();
      if (title) range.selectNode(title);
      const clear = title ? range.getBoundingClientRect().right + radius + 8 : 0;
      return { x: Math.max(box.left + box.width / 2, clear), y: Math.max(box.top - radius * 1.1, radius + 6) };
    }
    case 'corner': return { x: Math.min(box.right, width - radius - 6), y: box.top + radius * 0.4 };
    default: return { x: Math.min(box.right + radius * 1.5, width - radius - 6), y: middle };
  }
}

/**
 * One visit, from arriving to leaving: what is open, what is being told, and who
 * is leading.
 *
 * The visitor chooses: be guided, and the agent talks them through every topic,
 * one after another; or explore, and nothing moves until they move it. They can
 * change their mind at any time.
 *
 * Either way the visitor always wins. Every tap, drag, hold and key starts a new
 * `run`, and whatever was going on notices and stops. A guided visit picks up
 * again once they have been quiet for a moment.
 */
export function useVisit(profile: PublicProfileDto, refs: VisitRefs) {
  const portfolio = useMemo(() => buildPortfolio(profile), [profile]);
  const { lights, owner } = portfolio;
  const canTalk = profile.visibility === 'public';
  const voice = useHeldVoice(profile.username);
  const still = useReducedMotion();

  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<VisitMode>('arrive');
  const [place, setPlace] = useState<Place | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const [telling, setTelling] = useState(false);
  /** The visitor asked to be shown round. */
  const [guided, setGuided] = useState(false);

  const engine = useRef<OrbEngine | null>(null);
  const run = useRef(0);
  const leadTimer = useRef(0);
  const now = useRef({ mode, place, seen, spot, guided, inCall: false });
  now.current = { mode, place, seen, spot, guided, inCall: voice.status === 'live' };

  /** Stops whatever the orb was doing. Returns a check for "still this one". */
  const begin = useCallback(() => {
    const mine = ++run.current;
    window.clearTimeout(leadTimer.current);
    setTelling(false);
    return () => mine === run.current;
  }, []);

  const showMode = useCallback((next: VisitMode, dawn: number) => {
    setMode(next);
    engine.current?.setMode(next, dawn);
  }, []);

  const say = useCallback(async (text: string, mine: () => boolean, who: Caption['who'] = 'orb') => {
    if (!mine()) return false;
    setCaption({ text, who });
    setTelling(who === 'orb');
    await pause(readingTime(text));
    if (!mine()) return false;
    setTelling(false);
    return true;
  }, []);

  const toSpot = useCallback(async (key: string | null) => {
    const root = refs.root.current;
    const orb = engine.current;
    if (!root || !orb) return;
    setSpot(key);
    // The view may still have to bring this spot forward.
    await pause(40);
    const el = key ? root.querySelector<HTMLElement>(`[data-spot="${CSS.escape(key)}"]`) : null;
    if (el) await orb.flyTo(besideSpot(el, orb.radius(), orb.stage().width));
  }, [refs.root]);

  /* `open` and `lead` call each other through this ref, so neither has to be remade for the other. */
  const lead = useRef<(ms: number) => void>(() => {});

  const goHome = useCallback(() => {
    const mine = begin();
    setPlace(null);
    setSpot(null);
    setCaption(null);
    showMode('home', now.current.seen.size * DAWN_PER_PLACE);
    void engine.current?.rest();
    if (mine()) lead.current(LEAD_MS.home);
  }, [begin, showMode]);

  /** The night ends. With `text`, because something happened; otherwise everything has been seen. */
  const finish = useCallback((text: string) => {
    begin();
    setPlace(null);
    setSpot(null);
    showMode('end', DAWN);
    void engine.current?.rest();
    setCaption({ text, who: 'aside' });
  }, [begin, showMode]);

  const { openTour, tell: tellAloud, hush, listen } = voice;

  /** Moves the orb along what there is to see while the agent talks about it. */
  const stroll = useCallback(async (at: Place, going: () => boolean) => {
    if (still || (at.kind !== 'object' && at.kind !== 'road')) return;
    for (const { spot: key } of at.lines) {
      if (!going()) return;
      if (key) await toSpot(key);
      await pause(STROLL_MS);
    }
  }, [still, toSpot]);

  /**
   * Opens a place. `tell` goes through it: aloud when there is a call, in captions
   * when there is not. Without it, the agent is already doing the telling.
   */
  const open = useCallback(async (next: Place, { tell = true, at = null }: { tell?: boolean; at?: string | null } = {}) => {
    const mine = begin();
    const { place: was, seen: wasSeen } = now.current;
    const nowSeen = new Set(wasSeen).add(next.id);
    setSeen(nowSeen);
    setCaption(null);

    if (was !== next) {
      setSpot(null);
      setPlace(next);
      showMode('place', nowSeen.size * DAWN_PER_PLACE);
      if (engine.current) void engine.current.flyTo(watchPoint(engine.current.stage(), next.kind === 'meet'));
      await pause(still ? 60 : SETTLE_MS);
      if (!mine()) return;
    }
    if (at) await toSpot(at);
    if (!tell || !mine()) return;

    if (now.current.inCall) {
      let talking = true;
      const last = lights.every((light) => nowSeen.has(light.id));
      void stroll(next, () => talking && mine());
      const how = await tellAloud(next.id, { last: last && now.current.guided });
      talking = false;
      if (!mine() || how === 'interrupted') return;
      if (how === 'told') {
        if (!last) lead.current(LEAD_MS.aloud);
        return;
      }
    }

    for (const line of next.lines) {
      if (line.spot) await toSpot(line.spot);
      if (!(await say(line.text, mine))) return;
    }
    if (next.lines.length === 0) await pause(LEAD_MS.told);
    if (!mine() || next.kind === 'meet') return;
    setCaption(null);
    lead.current(LEAD_MS.told);
  }, [begin, lights, say, showMode, still, stroll, tellAloud, toSpot]);

  const next = useCallback(() => {
    const at = now.current;
    return lights.find((light) => !at.seen.has(light.id)) ?? null;
  }, [lights]);

  lead.current = (ms) => {
    window.clearTimeout(leadTimer.current);
    if (!now.current.guided) return;
    const mine = run.current;
    leadTimer.current = window.setTimeout(() => {
      if (mine !== run.current) return;
      const light = next();
      if (light) void open(light);
      else if (now.current.mode === 'place' && now.current.place?.kind !== 'meet') finish(THE_END);
    }, ms);
  };

  const setLead = useCallback((led: boolean) => {
    setGuided(led);
    now.current = { ...now.current, guided: led };
  }, []);

  /** The visitor said how they want to go round. The first time, the orb says who it is. */
  const choose = useCallback(async (led: boolean) => {
    const mine = begin();
    const arriving = now.current.mode === 'arrive';
    setLead(led);
    setCaption(null);
    if (led && lights.every((light) => now.current.seen.has(light.id))) {
      // Shown round once already: go round again.
      setSeen(new Set());
      now.current = { ...now.current, seen: new Set() };
    }
    if (arriving) {
      showMode('home', 0);
      void engine.current?.rest();
    }
    if (!led) { if (now.current.inCall) hush(); }
    else if (canTalk) {
      // No answer means no call: why is said by the effect below, and the captions carry on.
      const fresh = !now.current.inCall;
      if (!(await listen()) || !mine()) return;
      now.current = { ...now.current, inCall: true };
      if (fresh && arriving) {
        const how = await openTour();
        if (!mine() || how === 'interrupted') return;
        if (how === 'told') { lead.current(LEAD_MS.aloud); return; }
      }
    }
    if (arriving) {
      await pause(700);
      for (const text of greeting(profile.agentName, owner, profile.identity.tagline?.trim() || null, { led, canTalk })) {
        if (!(await say(text, mine))) return;
      }
      if (!mine()) return;
      setCaption(null);
    }
    lead.current(arriving ? LEAD_MS.greeted : LEAD_MS.aloud);
  }, [begin, canTalk, hush, lights, listen, openTour, owner, profile.agentName, profile.identity.tagline, say, setLead, showMode]);

  /** The visitor set the orb down on a spot, or pressed it. */
  const ask = useCallback(async (key: string) => {
    const from = now.current.place;
    if (!from) return;
    const mine = begin();
    setCaption(null);
    const there = toSpot(key);
    if (now.current.inCall) {
      const how = await tellAloud(from.id, { focusKey: key });
      if (!mine() || how === 'interrupted') return;
      if (how === 'told') { lead.current(LEAD_MS.asked); return; }
    }
    await there;
    const line = from.spots.find((item) => item.key === key)?.line;
    if (line && !(await say(line, mine))) return;
    if (!mine()) return;
    if (line) setCaption(null);
    lead.current(LEAD_MS.asked);
  }, [begin, say, tellAloud, toSpot]);

  const tap = useCallback(() => {
    const at = now.current;
    if (at.mode === 'arrive') { void choose(true); return; }
    if (at.mode === 'end') { setSeen(new Set()); now.current = { ...at, seen: new Set() }; goHome(); return; }
    const light = next();
    if (light) void open(light);
    else finish(THE_END);
  }, [choose, finish, goHome, next, open]);

  // ── the call ───────────────────────────────────────────────────────────────

  const { hold: holdVoice, release: releaseVoice, trouble, status, hearing, activity, transcript, screen } = voice;

  const hold = useCallback(() => {
    const mine = begin();
    if (!canTalk) { void say(LOCKED, mine, 'aside').then((said) => { if (said) lead.current(LEAD_MS.asked); }); return; }
    setCaption(null);
    holdVoice();
  }, [begin, canTalk, holdVoice, say]);

  useEffect(() => {
    if (!trouble) return;
    const mine = begin();
    void say(troubleLine(trouble, owner), mine, 'aside').then((said) => { if (said) { setCaption(null); lead.current(LEAD_MS.asked); } });
  }, [trouble, owner, begin, say]);

  /* What the agent puts on screen is a place too. It is doing the talking, so the orb only goes there. */
  const { slide, focusKey } = screen;
  useEffect(() => {
    if (status !== 'live') return;
    // What this page asked it to show comes back as well; that is already open.
    const shown = slide && placeForSlide(portfolio, slide, focusKey);
    if (shown && shown.place === now.current.place) { if (shown.spot && shown.spot !== now.current.spot) void toSpot(shown.spot); return; }
    if (!slide) { if (now.current.mode === 'place') { begin(); setPlace(null); setSpot(null); showMode('home', now.current.seen.size * DAWN_PER_PLACE); void engine.current?.rest(); } return; }
    if (shown) void open(shown.place, { tell: false, at: shown.spot });
  }, [status, slide, focusKey, portfolio, begin, open, showMode, toSpot]);

  /* It has answered, and nobody has said more: a guided visit goes on. */
  const answered = status === 'live' && activity === 'listening' && transcript?.who === 'agent' && !hearing;
  const asking = useRef(false);
  useEffect(() => { if (hearing) asking.current = true; }, [hearing]);
  useEffect(() => {
    if (!answered || !asking.current) return;
    const timer = window.setTimeout(() => { asking.current = false; lead.current(0); }, LEAD_MS.asked);
    return () => window.clearTimeout(timer);
  }, [answered]);

  /* The call ended by itself: pick the lead up again. */
  const wasLive = useRef(false);
  useEffect(() => {
    if (wasLive.current && status === 'off') lead.current(LEAD_MS.asked);
    wasLive.current = status === 'live';
  }, [status]);

  const orbVoice: OrbVoice =
    hearing ? 'listening'
    : status === 'waking' ? 'waking'
    : status === 'live' && activity === 'speaking' ? 'speaking'
    : telling ? 'telling'
    : 'quiet';
  useEffect(() => { engine.current?.setVoice(orbVoice); }, [orbVoice, ready]);

  // ── the engine ─────────────────────────────────────────────────────────────

  const actions = useRef({ tap, hold, release: releaseVoice });
  actions.current = { tap, hold, release: releaseVoice };
  const { amplitudeRef } = voice;

  useEffect(() => {
    const { root, valley, orb, handle } = refs;
    if (!root.current || !valley.current || !orb.current || !handle.current) return;
    const made = createOrbEngine({
      root: root.current, valley: valley.current, orb: orb.current, handle: handle.current, amplitude: amplitudeRef, still,
      onReady: () => setReady(true),
      onTap: () => actions.current.tap(),
      onHold: () => actions.current.hold(),
      onRelease: () => actions.current.release(),
      // Nothing may move under the visitor's hand, so the telling stops too.
      onTake: () => { begin(); hush(); },
      onMiss: () => lead.current(LEAD_MS.asked),
      onResize: () => {
        const { mode: at, spot: key } = now.current;
        if (at === 'place' && key) void toSpot(key);
        else void engine.current?.rest();
      },
    });
    engine.current = made;
    made.setMode(now.current.mode, 0);
    return () => { made.dispose(); engine.current = null; };
  }, [refs, amplitudeRef, still, begin, hush, toSpot]);

  useEffect(() => () => { run.current += 1; window.clearTimeout(leadTimer.current); }, []);

  useEffect(() => {
    const back = (event: KeyboardEvent) => { if (event.key === 'Escape' && now.current.mode === 'place') goHome(); };
    window.addEventListener('keydown', back);
    return () => window.removeEventListener('keydown', back);
  }, [goHome]);

  // ── what to show at the bottom ─────────────────────────────────────────────

  const line: Caption | null =
    caption ? caption
    : status === 'waking' ? { text: WAKING, who: 'aside' }
    : status === 'live' && transcript ? { text: nowSaying(transcript.text), who: transcript.who === 'visitor' ? 'visitor' : 'orb' }
    : hearing ? { text: LISTENING, who: 'aside' }
    : null;

  return {
    ready, mode, place, spot, seen, lights, canTalk, guided,
    choose: (led: boolean) => void choose(led),
    caption: line,
    inCall: status === 'live',
    openPlace: (id: string) => { const found = portfolio.places.get(id); if (found) void open(found); },
    ask: (key: string) => void ask(key),
    /** A ring was chosen: its link has opened in another tab. */
    leave: () => finish(GOODBYE),
    goHome,
    /** Somewhere empty was pressed. */
    pressEmpty: () => { if (now.current.mode === 'place') { hush(); goHome(); } },
    /** Ending the call ends the tour too: they asked for quiet. */
    hangUp: () => { begin(); setLead(false); voice.hangUp(); },
  };
}

export type Visit = ReturnType<typeof useVisit>;
