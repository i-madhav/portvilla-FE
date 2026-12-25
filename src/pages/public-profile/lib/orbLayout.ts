/*
 * Where the orb sits and how large it is. Pure, so the same answer holds after a
 * resize or a turn of the phone.
 */

export type VisitMode = 'arrive' | 'home' | 'place' | 'end';

export interface Point { x: number; y: number }
export interface Stage { width: number; height: number; narrow: boolean }

/** Matches the media query in visit.css: a phone, or any screen taller than it is wide. */
export const isNarrow = (width: number, height: number) => width < 720 || width < height;

const MIDDLE = { wide: 0.52, tall: 0.5 };

export function restPoint({ width, height, narrow }: Stage): Point {
  return { x: width / 2, y: height * (narrow ? MIDDLE.tall : MIDDLE.wide) };
}

/** Where the orb waits while a place comes up: over the rings it can be set in, else out of the way of a title. */
export function watchPoint({ width, height, narrow }: Stage, overMiddle: boolean): Point {
  if (overMiddle) return { x: width / 2, y: height * (narrow ? 0.24 : 0.26) };
  return { x: width * 0.88, y: height * (narrow ? 0.2 : 0.22) };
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
  place: { cam: 11.2, tilt: 0.09, hush: 0.94 },
  end: { cam: 10.6, tilt: 0.1, hush: 0 },
};
