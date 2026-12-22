/*
 * Where the lights and the orb sit. Pure: the engine asks every frame, so the
 * same answer holds after a resize or a turn of the phone.
 */

export type VisitMode = 'arrive' | 'home' | 'place' | 'end';

export interface Point { x: number; y: number }
export interface Stage { width: number; height: number; narrow: boolean }

/** Matches the media query in visit.css: a phone, or any screen taller than it is wide. */
export const isNarrow = (width: number, height: number) => width < 720 || width < height;

/** Lights round the orb, as shares of the screen, clear of the caption at the bottom. */
const WIDE: [number, number][] = [[0.21, 0.36], [0.37, 0.17], [0.66, 0.2], [0.81, 0.44], [0.15, 0.64], [0.86, 0.7]];
const TALL: [number, number][] = [[0.25, 0.21], [0.75, 0.24], [0.2, 0.64], [0.8, 0.66], [0.5, 0.115], [0.5, 0.71]];

const MIDDLE = { wide: 0.5, tall: 0.47 };

export function restPoint({ width, height, narrow }: Stage): Point {
  return { x: width / 2, y: height * (narrow ? MIDDLE.tall : MIDDLE.wide) };
}

/** Where the orb waits while a place comes up: over the rings it can be set in, else out of the way of a title. */
export function watchPoint({ width, height, narrow }: Stage, overMiddle: boolean): Point {
  if (overMiddle) return { x: width / 2, y: height * (narrow ? 0.14 : 0.2) };
  return { x: width * 0.85, y: height * (narrow ? 0.11 : 0.2) };
}

/** Light `i` while nothing is open. */
export function lightAtHome(i: number, { width, height, narrow }: Stage): Point {
  const [x, y] = (narrow ? TALL : WIDE)[i % WIDE.length];
  return { x: x * width, y: y * height };
}

/** Light `i` of `count` while a place is open: a low row at the bottom, without the one that is open. */
export function lightInRow(i: number, count: number, open: number, { width, height, narrow }: Stage): Point {
  const others = open < 0 ? count : count - 1;
  if (i === open) return { x: width / 2, y: height };
  const at = open >= 0 && i > open ? i - 1 : i;
  const gap = Math.min(narrow ? 104 : 148, (width - (narrow ? 24 : 160)) / Math.max(others, 1));
  return { x: width / 2 + (at - (others - 1) / 2) * gap, y: height - (narrow ? 58 : 54) };
}

/** The orb's radius. It is the subject on arrival and a pointer inside a place. */
export function orbRadius(mode: VisitMode, { height, narrow }: Stage): number {
  if (mode === 'arrive' || mode === 'end') return narrow ? 88 : Math.min(118, height * 0.135);
  if (mode === 'home') return narrow ? 62 : Math.min(84, height * 0.095);
  return narrow ? 27 : Math.min(38, height * 0.044);
}

/** The camera for each moment: arriving looks out of the cave, a place is out in the valley. */
export const VIEW: Record<VisitMode, { cam: number; tilt: number; hush: number }> = {
  arrive: { cam: 15.9, tilt: 0.02, hush: 0 },
  home: { cam: 12.6, tilt: 0.07, hush: 0 },
  place: { cam: 11.2, tilt: 0.09, hush: 0.78 },
  end: { cam: 10.6, tilt: 0.1, hush: 0 },
};
