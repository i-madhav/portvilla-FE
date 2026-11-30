import type { KeyboardEvent } from 'react';
import { useAutoAdvance, type AutoAdvance } from '@app/hooks/useAutoAdvance';

export interface DeckNavigation extends Omit<AutoAdvance, 'goTo'> {
  count: number;
  /** Shows slide `index` (clamped to the deck) and stops autoplay. */
  goTo: (index: number) => void;
  /** Moves by `by` slides — the ← → buttons. */
  step: (by: number) => void;
  /** Put on the element that holds the deck: ← → PageUp PageDown Home End. */
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/** Where a key takes the deck, or `null` when the key is not the deck's. */
function keyTarget(key: string, index: number, count: number): number | null {
  switch (key) {
    case 'ArrowRight':
    case 'PageDown': // a presentation clicker's "next"
      return index + 1;
    case 'ArrowLeft':
    case 'PageUp':
      return index - 1;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

function isEditable(target: EventTarget): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/**
 * The owner's deck player state: which slide, the keys that move it, and an
 * autoplay that waits for Play (plan §9).
 *
 * The keys belong to the element that holds the deck, not to the window —
 * the dashboard is full of forms, and a global ← would steal the caret from
 * every one of them. Modified keys (Alt+← is Back) pass through untouched.
 *
 * Any move the owner makes stops autoplay: stepping, picking a slide on the
 * filmstrip or pressing a key is taking control (plan §9, Phase 7 "watch for").
 * The deck does not wrap; the last slide is the end of the story.
 */
export function useDeckNavigation(count: number, dwellMs: (index: number) => number): DeckNavigation {
  const auto = useAutoAdvance(count, dwellMs, { autoplay: false });
  const goTo = (index: number) => auto.goTo(Math.max(0, Math.min(count - 1, index)));

  return {
    ...auto,
    count,
    goTo,
    step: (by) => goTo(auto.index + by),
    onKeyDown: (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (isEditable(event.target)) return;
      const target = keyTarget(event.key, auto.index, count);
      if (target === null) return;
      event.preventDefault();
      goTo(target);
    },
  };
}
