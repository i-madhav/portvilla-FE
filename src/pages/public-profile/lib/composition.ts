import type { CSSProperties } from 'react';
import { cssVars } from '@app/lib/ui/cssVars';

/**
 * The three rules every composition follows (plan Appendix C), written once:
 * type rises in the order the composition states at a 40ms stagger, each
 * composition caps what it shows, and a capped list ends in "+N more".
 */

/**
 * Props that make any element one line of the entrance: the `pv-rise`
 * animation, delayed by its place `i` in the sequence. `Rise` wraps this in a
 * div; a list item, a chip or a tile spreads it onto itself instead, so the
 * markup stays semantic and nothing gets an extra wrapper.
 *
 * `--pv-i` is inherited, so a figure inside the element (a meter, an arc)
 * can start on the same beat without being told.
 */
export function rise(i: number, className?: string): { className: string; style: CSSProperties } {
  return {
    className: className ? `pv-rise ${className}` : 'pv-rise',
    style: cssVars({ '--pv-i': i }),
  };
}

/**
 * Hands out consecutive stagger indices, so a composition states its entrance
 * order by the order it asks — never by hand-counted numbers that go stale when
 * a line is added. `next(n)` reserves `n` beats (a name that rises word by
 * word, a row of chips) and returns the first.
 */
export function staggerSequence(start = 0): (beats?: number) => number {
  let upcoming = start;
  return (beats = 1) => {
    const at = upcoming;
    upcoming += beats;
    return at;
  };
}

/** The first `max` items and how many were left out. */
export function capped<T>(items: readonly T[], max: number): { shown: T[]; more: number } {
  const shown = items.slice(0, max);
  return { shown, more: items.length - shown.length };
}

/**
 * How many beats a capped list takes: one per shown item, plus one for the
 * "+N more" chip when there is one.
 */
export function beatsFor(count: number, max: number): number {
  return Math.min(count, max + 1);
}
