import { useEffect, useState, type FocusEvent } from 'react';
import { useReducedMotion } from './useReducedMotion';

/** Spread onto the region that autoplays: hovering it or focusing inside it pauses. */
export interface PauseProps {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

export interface AutoAdvanceOptions {
  /**
   * Start playing on mount (the default — a testimonial deck). `false` waits
   * for `play()`: the owner's deck player starts only when asked.
   */
  autoplay?: boolean;
}

export interface AutoAdvance {
  index: number;
  /** Shows item `index` and hands control to the viewer: autoplay stops. */
  goTo: (index: number) => void;
  /** Plays from here, or from the first item when already on the last. */
  play: () => void;
  stop: () => void;
  /** True while autoplay is on and has somewhere left to go. */
  playing: boolean;
  /** True while playing but held by hover or focus. */
  held: boolean;
  pauseProps: PauseProps;
}

/**
 * `auto` is the implicit autoplay a region starts with, and reduced motion
 * vetoes it. `playing` is autoplay someone asked for with `play()`, which
 * reduced motion does not veto — the viewer chose it.
 */
type Mode = 'auto' | 'playing' | 'stopped';

/**
 * Steps through `count` items, dwelling on each for `dwellMs(index)` — once.
 * It stops on the last item rather than wrapping: plan §7 lets nothing on a
 * slide loop except the ground.
 *
 * Autoplay content has to be pausable (WCAG 2.2.2), so it holds while the
 * pointer is over the region or focus is inside it and restarts the current
 * dwell when both leave. Picking an item stops it until `play()` is called
 * again. Under reduced motion the implicit autoplay never starts: the first
 * item stays, and the viewer steps.
 *
 * Two consumers: the testimonials slide (implicit, never resumed) and the
 * owner's deck player (explicit Play and Pause).
 */
export function useAutoAdvance(
  count: number,
  dwellMs: (index: number) => number,
  { autoplay = true }: AutoAdvanceOptions = {},
): AutoAdvance {
  const reduced = useReducedMotion();
  const [requested, setRequested] = useState(0);
  const [mode, setMode] = useState<Mode>(autoplay ? 'auto' : 'stopped');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // A fresher list with fewer items must not leave the index past the end.
  const index = Math.min(requested, Math.max(0, count - 1));
  const active = mode === 'playing' || (mode === 'auto' && !reduced);
  const playing = active && index < count - 1;
  const held = playing && (hovered || focused);
  const running = playing && !held;
  const dwell = dwellMs(index);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setRequested(index + 1), dwell);
    return () => window.clearTimeout(timer);
  }, [running, index, dwell]);

  return {
    index,
    goTo: (next) => {
      setMode('stopped');
      setRequested(next);
    },
    play: () => {
      if (index >= count - 1) setRequested(0);
      setMode('playing');
    },
    stop: () => setMode('stopped'),
    playing,
    held,
    pauseProps: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      // Moving focus between two controls inside the region is not leaving it.
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
    },
  };
}
