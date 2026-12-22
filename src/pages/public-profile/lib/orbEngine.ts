import { DISC_RATIO, createOrbRenderer, mockAmplitude } from '@app/lib/orb/orbRenderer';
import { CAM_START } from '@app/lib/valley/layers';
import { createNightValley } from '@app/lib/valley/nightValley';
import { VIEW, isNarrow, lightAtHome, lightInRow, orbRadius, restPoint, type Point, type Stage, type VisitMode } from './orbLayout';

/*
 * The orb as something you can take hold of, and the valley it lights.
 *
 * One animation frame moves the orb on a spring, draws the valley from where it
 * is, and places the lights. None of that goes through React: the visit's
 * components say what is happening (`setMode`, `flyTo`, `setVoice`) and the
 * engine says what the visitor did (`onTap`, `onHold`, `onRelease`).
 *
 * Setting the orb down on something presses it. Every such thing is a real
 * button or link marked `data-target`, so a click, a key and a drop are one path.
 */

/**
 * What the orb is doing out loud. `telling` is a caption with no voice behind
 * it: the orb stirs, but does not pretend to speak.
 */
export type OrbVoice = 'quiet' | 'telling' | 'speaking' | 'waking' | 'listening';

export interface OrbEngineOptions {
  /** Holds every `data-target` and `data-light`. */
  root: HTMLElement;
  valley: HTMLCanvasElement;
  orb: HTMLCanvasElement;
  /** The orb's own button, moved with it. */
  handle: HTMLButtonElement;
  /** The agent's voice, 0 to 1, while it is speaking. */
  amplitude: { current: number };
  /** Reduced motion: no drift, no waves, and moves that arrive at once. */
  still: boolean;
  onReady: () => void;
  onTap: () => void;
  onHold: () => void;
  onRelease: () => void;
  /** The visitor took the orb: whatever was leading them should stop. */
  onTake: () => void;
  /** Set down on nothing. */
  onMiss: () => void;
  onResize: () => void;
}

export interface OrbEngine {
  setMode: (mode: VisitMode, dawn: number, openLight: number) => void;
  setVoice: (voice: OrbVoice) => void;
  /** Resolves when it gets there, or when it is sent somewhere else. */
  flyTo: (point: Point, radius?: number) => Promise<void>;
  /** Back to the middle. */
  rest: () => Promise<void>;
  radius: () => number;
  stage: () => Stage;
  dispose: () => void;
}

const HOLD_MS = 280;
const DRAG_PX = 9;
/** How near an edge of the orb must come to wake what it is over. */
const REACH_PX = 22;
const ARRIVED_PX = 10;
const FLIGHT_MS = 1500;
/** The smallest the orb's button may be: a fingertip. */
const MIN_HANDLE = 30;
/** The canvas and the button are laid out at one size and moved with transforms (visit.css). */
const ORB_BOX = 640;
const HANDLE_BOX = 120;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Framerate-free easing: `rest` is what remains of the gap after a second. */
const settle = (rest: number, dt: number) => 1 - rest ** dt;

export function createOrbEngine(options: OrbEngineOptions): OrbEngine {
  const { root, handle, still } = options;
  const drawOrb = createOrbRenderer(options.orb);
  drawOrb?.resize(ORB_BOX);
  if (!drawOrb) root.dataset.plainOrb = 'true';
  const valley = createNightValley(options.valley);
  if (!valley) root.dataset.plainNight = 'true';

  let stage: Stage = { width: 1, height: 1, narrow: false };
  let mode: VisitMode = 'arrive';
  let voice: OrbVoice = 'quiet';
  let openLight = -1;
  let anchor: Point = { x: 0, y: 0 };
  let flight = 0;
  let disposed = false;

  const orb = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 10, tr: 10, scale: 1, amplitude: 0, held: false };
  const view = { cam: CAM_START - 0.6, tilt: 0.02, dawn: 0, hush: 0 };
  const wanted = { ...view };
  const lights = new Map<HTMLElement, { x: number; y: number; near: number }>();

  // ── the frame ──────────────────────────────────────────────────────────────

  const moveOrb = (dt: number, time: number) => {
    const drift = still || orb.held ? 0 : Math.sin(time * 1.3) * orb.r * 0.06;
    if (still && !orb.held) {
      orb.x = orb.tx; orb.y = orb.ty; orb.vx = 0; orb.vy = 0; orb.r = orb.tr;
      return;
    }
    const stiffness = orb.held ? 300 : 46;
    const damping = 2 * Math.sqrt(stiffness) * (orb.held ? 0.85 : 0.92);
    // Two half steps keep the stiff spring stable on a slow frame.
    for (let i = 0; i < 2; i += 1) {
      const h = dt / 2;
      orb.vx += ((orb.tx - orb.x) * stiffness - orb.vx * damping) * h;
      orb.vy += ((orb.ty + drift - orb.y) * stiffness - orb.vy * damping) * h;
      orb.x += orb.vx * h;
      orb.y += orb.vy * h;
    }
    orb.r = mix(orb.r, orb.tr, settle(0.004, dt));
  };

  const VOICE_SCALE: Record<OrbVoice, number> = { quiet: 1, telling: 1.02, speaking: 1.05, waking: 1.12, listening: 1.24 };

  const loudness = (time: number): number => {
    switch (voice) {
      case 'speaking': return Math.max(options.amplitude.current, still ? 0.2 : mockAmplitude(time) * 0.35);
      case 'telling': return still ? 0 : mockAmplitude(time) * 0.3;
      case 'listening': return 0.16 + (still ? 0 : Math.abs(Math.sin(time * 5) * Math.sin(time * 2.3)) * 0.3);
      case 'waking': return still ? 0.2 : 0.2 + 0.2 * Math.sin(time * 6);
      default: return 0;
    }
  };

  const paintOrb = (time: number) => {
    const speed = Math.hypot(orb.vx, orb.vy);
    const stretch = Math.min(0.22, speed / 6500);
    const turn = Math.atan2(orb.vy, orb.vx);
    const size = (orb.r * 2) / DISC_RATIO / ORB_BOX;
    options.orb.style.transform =
      `translate3d(${orb.x - ORB_BOX / 2}px, ${orb.y - ORB_BOX / 2}px, 0) rotate(${turn}rad) scale(${size * (1 + stretch)}, ${size * (1 - stretch)}) rotate(${-turn}rad)`;
    const touch = Math.max(MIN_HANDLE, orb.r * 1.12) / (HANDLE_BOX / 2);
    handle.style.transform = `translate3d(${orb.x - HANDLE_BOX / 2}px, ${orb.y - HANDLE_BOX / 2}px, 0) scale(${touch})`;
    drawOrb?.draw(time, orb.amplitude, orb.scale);
  };

  const placeLights = (dt: number, time: number) => {
    const els = [...root.querySelectorAll<HTMLElement>('[data-light]')];
    els.forEach((el, i) => {
      const home = lightAtHome(i, stage);
      const goal = mode === 'place'
        ? lightInRow(i, els.length, openLight, stage)
        : { x: home.x + (still ? 0 : Math.sin(time * 0.5 + i * 2) * 6), y: home.y + (still ? 0 : Math.cos(time * 0.43 + i) * 7) };
      const at = lights.get(el) ?? { ...goal, near: 0 };
      const k = still ? 1 : settle(0.01, dt);
      at.x = mix(at.x, goal.x, k);
      at.y = mix(at.y, goal.y, k);
      const gap = Math.hypot(orb.x - at.x, orb.y - at.y) - orb.r;
      at.near = mix(at.near, clamp(1 - gap / (stage.height * 0.2), 0, 1), 0.12);
      lights.set(el, at);
      el.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      el.style.setProperty('--pv-near', at.near.toFixed(2));
    });
  };

  /** Anything marked `data-lit` is told where the orb is, to light itself from there. */
  const lightThings = () => {
    root.querySelectorAll<HTMLElement>('[data-lit]').forEach((el) => {
      const box = el.getBoundingClientRect();
      el.style.setProperty('--pv-lx', `${(orb.x - box.left).toFixed(0)}px`);
      el.style.setProperty('--pv-ly', `${(orb.y - box.top).toFixed(0)}px`);
      const gap = Math.hypot(Math.max(box.left - orb.x, 0, orb.x - box.right), Math.max(box.top - orb.y, 0, orb.y - box.bottom));
      el.style.setProperty('--pv-near', clamp(1 - gap / (stage.height * 0.42), 0, 1).toFixed(2));
    });
  };

  // ── what the orb is over ───────────────────────────────────────────────────

  let over: HTMLElement | null = null;
  const wake = (el: HTMLElement | null) => {
    if (el === over) return;
    delete over?.dataset.over;
    over = el;
    if (over) over.dataset.over = 'true';
  };
  const underOrb = (): HTMLElement | null => {
    let best: HTMLElement | null = null;
    let nearest = orb.r + REACH_PX;
    root.querySelectorAll<HTMLElement>('[data-target]').forEach((el) => {
      const box = el.getBoundingClientRect();
      if (box.width === 0) return;
      const gap = Math.hypot(Math.max(box.left - orb.x, 0, orb.x - box.right), Math.max(box.top - orb.y, 0, orb.y - box.bottom));
      // Inside several at once, the smallest is the one meant.
      const reach = gap > 0 ? gap : -1 / (box.width * box.height);
      if (reach < nearest) { nearest = reach; best = el; }
    });
    return best;
  };

  /** Where the mouse was last known to be, so a thing that arrives under a still one is not taken for a choice. */
  const mouse = { x: NaN, y: NaN };
  const follow = (event: PointerEvent) => { mouse.x = event.clientX; mouse.y = event.clientY; };
  /** A mouse wakes what it is over. Not `:hover`: after a tap that sticks to whatever is there next. */
  const pointAt = (event: PointerEvent) => {
    if (orb.held || event.pointerType !== 'mouse') return;
    if (event.clientX === mouse.x && event.clientY === mouse.y) { wake(null); return; }
    wake(event.target instanceof Element ? event.target.closest<HTMLElement>('[data-target]') : null);
  };
  root.addEventListener('pointerover', pointAt);
  root.addEventListener('pointermove', follow);
  root.addEventListener('pointerup', follow);

  let last = 0;
  let time = 0;
  let raf = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.04);
    last = now;
    if (!still) time += dt;

    moveOrb(dt, time);
    orb.scale = mix(orb.scale, orb.held && voice !== 'listening' ? 1.1 : VOICE_SCALE[voice], settle(0.0005, dt));
    orb.amplitude = mix(orb.amplitude, loudness(time), voice === 'quiet' ? 0.1 : 0.4);
    view.cam = mix(view.cam, wanted.cam, settle(0.12, dt));
    view.tilt = mix(view.tilt, wanted.tilt, settle(0.12, dt));
    view.dawn = mix(view.dawn, wanted.dawn, settle(0.25, dt));
    view.hush = mix(view.hush, wanted.hush, settle(0.03, dt));

    placeLights(dt, time);
    lightThings();
    paintOrb(time);
    valley?.draw({ time, amplitude: orb.amplitude, x: orb.x, y: orb.y, r: orb.r, ...view });
    if (orb.held) wake(underOrb());
    else if (over && !over.isConnected) over = null;
  };

  // ── the visitor's hand ─────────────────────────────────────────────────────

  let press: { x: number; y: number; dx: number; dy: number; moved: boolean; talking: boolean; timer: number } | null = null;

  const down = (event: PointerEvent) => {
    if (press || (event.pointerType === 'mouse' && event.button !== 0)) return;
    handle.setPointerCapture(event.pointerId);
    press = {
      x: event.clientX, y: event.clientY, dx: orb.x - event.clientX, dy: orb.y - event.clientY, moved: false, talking: false,
      timer: window.setTimeout(() => {
        if (!press || press.moved || mode === 'arrive' || mode === 'end') return;
        press.talking = true;
        options.onHold();
      }, HOLD_MS),
    };
  };
  const drag = (event: PointerEvent) => {
    if (!press || press.talking || mode === 'arrive' || mode === 'end') return;
    if (!press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_PX) {
      press.moved = true;
      window.clearTimeout(press.timer);
      orb.held = true;
      root.dataset.held = 'true';
      options.onTake();
    }
    if (press.moved) {
      orb.tx = clamp(event.clientX + press.dx, 0, stage.width);
      orb.ty = clamp(event.clientY + press.dy, 0, stage.height);
    }
  };
  const up = (event: PointerEvent) => {
    if (!press) return;
    const { talking, moved, timer } = press;
    press = null;
    window.clearTimeout(timer);
    orb.held = false;
    delete root.dataset.held;
    if (talking) { options.onRelease(); return; }
    if (!moved) { if (event.type === 'pointerup') options.onTap(); return; }
    const target = over;
    wake(null);
    if (target && event.type === 'pointerup') {
      // It stays where it was set down; whatever opens moves it from there.
      anchor = { x: orb.x, y: orb.y };
      orb.tx = orb.x;
      orb.ty = orb.y;
      target.click();
      return;
    }
    orb.tx = anchor.x;
    orb.ty = anchor.y;
    options.onMiss();
  };
  const keyDown = (event: KeyboardEvent) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.key === 'Enter' || mode === 'arrive' || mode === 'end') { options.onTap(); return; }
    press = { x: 0, y: 0, dx: 0, dy: 0, moved: false, talking: true, timer: 0 };
    options.onHold();
  };
  const keyUp = (event: KeyboardEvent) => {
    if (event.key === ' ' && press?.talking) { press = null; options.onRelease(); }
  };
  /** Focus lost mid-hold: a key that will never come up must not keep the microphone open. */
  const blur = () => { if (press?.talking) { press = null; options.onRelease(); } };
  const noMenu = (event: Event) => event.preventDefault();

  const listeners: [string, EventListener][] = [
    ['pointerdown', down as EventListener], ['pointermove', drag as EventListener], ['pointerup', up as EventListener], ['pointercancel', up as EventListener],
    ['keydown', keyDown as EventListener], ['keyup', keyUp as EventListener], ['blur', blur], ['contextmenu', noMenu],
  ];
  listeners.forEach(([type, listener]) => handle.addEventListener(type, listener));

  // ── size ───────────────────────────────────────────────────────────────────

  const measure = () => {
    const { clientWidth: width, clientHeight: height } = root;
    if (width === stage.width && height === stage.height) return;
    stage = { width, height, narrow: isNarrow(width, height) };
    valley?.resize(width, height);
    orb.tr = orbRadius(mode, stage);
    lights.clear();
    options.onResize();
  };
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  measure();
  const start = restPoint(stage);
  Object.assign(orb, { x: start.x, y: stage.height * 0.86, tx: start.x, ty: start.y });
  anchor = start;
  raf = requestAnimationFrame(frame);
  void (valley?.ready ?? Promise.resolve()).then(() => { if (!disposed) options.onReady(); });

  const flyTo = async (point: Point, radius?: number) => {
    const mine = ++flight;
    anchor = point;
    if (!orb.held) { orb.tx = point.x; orb.ty = point.y; }
    if (radius !== undefined) orb.tr = radius;
    const began = performance.now();
    while (mine === flight && !disposed && performance.now() - began < FLIGHT_MS && Math.hypot(orb.x - point.x, orb.y - point.y) > ARRIVED_PX) {
      await new Promise((next) => requestAnimationFrame(next));
    }
  };

  return {
    setMode(next, dawn, light) {
      mode = next;
      openLight = light;
      orb.tr = orbRadius(next, stage);
      Object.assign(wanted, VIEW[next], { dawn });
    },
    setVoice(next) { voice = next; },
    flyTo,
    rest: () => flyTo(restPoint(stage)),
    radius: () => orb.tr,
    stage: () => stage,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      if (press) window.clearTimeout(press.timer);
      root.removeEventListener('pointerover', pointAt);
      root.removeEventListener('pointermove', follow);
      root.removeEventListener('pointerup', follow);
      listeners.forEach(([type, listener]) => handle.removeEventListener(type, listener));
      drawOrb?.dispose();
      valley?.dispose();
    },
  };
}
