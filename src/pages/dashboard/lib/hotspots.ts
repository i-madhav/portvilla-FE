import type { HotspotDto } from '@typings/profileApi';

// ─── Hotspots: geometry and completeness ────────────────────────────────────
// A hotspot is a rectangle in percentages of the screenshot's own box (plan
// §15), so it holds at any displayed size. Every edit — a drag, an arrow key —
// goes through here and comes out inside the image, on the API's terms:
// 0 ≤ x, y and x + w, y + h ≤ 100, with a floor on size so a stray click is not
// a region. Values are rounded to a tenth: finer than any screen needs, and
// coarse enough that `x + w` never lands on 100.0000001.

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Smaller than this is a click, not a drawn region. */
export const MIN_REGION = 2;

/** Where a new region lands when it is added without drawing (keyboard, or a tap). */
export const DEFAULT_REGION: Region = { x: 40, y: 40, w: 20, h: 20 };

const round = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A default region stepped down and right of the last, so two added in a row do not hide each other. */
export function newRegion(count: number): Region {
  return moveRegion(DEFAULT_REGION, count * 4, count * 4);
}

/** A pointer position as a percentage of the element's rendered box, clamped to it. */
export function pointIn(rect: DOMRect, clientX: number, clientY: number): Point {
  return {
    x: clamp(((clientX - rect.left) / rect.width) * 100, 0, 100),
    y: clamp(((clientY - rect.top) / rect.height) * 100, 0, 100),
  };
}

/** The rectangle between two corners, in either drag direction. */
export function regionBetween(a: Point, b: Point): Region {
  return fitRegion({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
}

export function isDrawn(region: Region): boolean {
  return region.w >= MIN_REGION && region.h >= MIN_REGION;
}

/** Shifted by `dx, dy`, stopping at the image's edge rather than shrinking. */
export function moveRegion(region: Region, dx: number, dy: number): Region {
  return fitRegion({ ...region, x: clamp(region.x + dx, 0, 100 - region.w), y: clamp(region.y + dy, 0, 100 - region.h) });
}

/** Grown or shrunk from its top-left corner, never below the floor or past the edge. */
export function resizeRegion(region: Region, dw: number, dh: number): Region {
  return fitRegion({
    ...region,
    w: clamp(region.w + dw, MIN_REGION, 100 - region.x),
    h: clamp(region.h + dh, MIN_REGION, 100 - region.y),
  });
}

/** Rounded, and pulled inside the image on both axes. */
export function fitRegion(region: Region): Region {
  const x = clamp(round(region.x), 0, 100);
  const y = clamp(round(region.y), 0, 100);
  return { x, y, w: clamp(round(region.w), 0, round(100 - x)), h: clamp(round(region.h), 0, round(100 - y)) };
}

/** Complete when the API would accept it: a label and a note, both non-blank. */
export function isHotspotComplete(hotspot: HotspotDto): boolean {
  return hotspot.label.trim().length > 0 && hotspot.note.trim().length > 0;
}
