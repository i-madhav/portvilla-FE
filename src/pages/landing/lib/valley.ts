import { FRAME, LAYER_COUNT, type IntroFrame } from './introFrame';

/*
 * The valley's layers and light, painted from one `introFrame`. The intro
 * paints it every frame; `ValleyScene` paints it once, frozen at a given p.
 * Lengths are frame units times the frame's scale `s` (CSS px per unit).
 */

/* Recoloured scene layers, back to front (launch 1.6, step 1); their paint order is in landing.css. */
export const LAYERS = Array.from({ length: LAYER_COUNT }, (_, i) => `/scene/l${i + 1}.webp`);

/* Light layers are drawn at this half-size (frame units) and scaled to the glow they show. */
export const LIGHT_R = 300;

export interface ValleyEls {
  layers: (HTMLImageElement | null)[];
  sky: HTMLDivElement | null;
  rays: HTMLDivElement | null;
  mist: HTMLDivElement | null;
  halo: HTMLDivElement | null;
  dim: HTMLDivElement | null;
  spill: HTMLDivElement | null;
  vignette: HTMLDivElement | null;
}

export const emptyValley = (): ValleyEls => ({
  layers: [], sky: null, rays: null, mist: null, halo: null, dim: null, spill: null, vignette: null,
});

export function move(el: HTMLElement | null, transform: string, opacity?: number) {
  if (!el) return;
  el.style.transform = transform;
  if (opacity !== undefined) el.style.opacity = opacity.toFixed(3);
}

/** On resize: the round light layers are a fixed box on the frame's centre line. */
export function sizeValley(els: ValleyEls, s: number) {
  const box = {
    left: `${(FRAME.cx - LIGHT_R) * s}px`,
    top: `${-LIGHT_R * s}px`,
    width: `${2 * LIGHT_R * s}px`,
    height: `${2 * LIGHT_R * s}px`,
  };
  for (const el of [els.sky, els.rays, els.spill, els.halo]) if (el) Object.assign(el.style, box);
}

/** One frame of the layers and the light; only transform and opacity change. */
export function paintValley(els: ValleyEls, f: IntroFrame, s: number) {
  const at = (y: number) => `translate3d(0,${(y * s).toFixed(1)}px,0)`;
  f.layers.forEach((layer, i) => move(els.layers[i], `${at(layer.y)} scale(${layer.scale.toFixed(4)})`, layer.opacity));

  const orbAt = at(f.orb.y);
  const scaled = (r: number) => `${orbAt} scale(${(r / LIGHT_R).toFixed(4)})`;
  move(els.sky, scaled(f.glow), f.lit);
  move(els.rays, `${orbAt} rotate(${f.rays.toFixed(2)}deg) scale(${((f.glow * 0.95) / LIGHT_R).toFixed(4)})`, 0.55 * f.rise);
  move(els.spill, scaled(f.glow * 1.6), f.rise);
  move(els.halo, scaled(f.orb.d * 1.1), f.lit);
  move(els.mist, at(f.tilt), f.lit);
  if (els.dim) els.dim.style.opacity = (0.5 * (1 - f.rise)).toFixed(3);
  move(els.vignette, at(f.orb.y - FRAME.h / 2), f.rise);
}
