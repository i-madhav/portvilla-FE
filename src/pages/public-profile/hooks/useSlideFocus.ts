import { useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import type { FocusKey } from '@typings/slides';

/**
 * Lights the one element on a slide the agent is pointing at (plan §15).
 *
 * Renderers mark what can be pointed at with `data-focus-key`; this finds the
 * match inside the returned ref, gives it `pv-focus`, marks the slide as
 * focusing (CSS dims everything else that is focusable) and scrolls it into
 * view with `block: 'nearest'`, so a match already on screen never moves.
 *
 * A key nothing carries does nothing: the agent's menu can name something
 * this renderer caps out of view, and the answer still happens by voice.
 * The focus belongs to one slide — the host passes null to a leaving layer
 * and a new slide mounts a new layer, so it clears on every slide change.
 */
export function useSlideFocus<T extends HTMLElement>(focusKey: FocusKey | null) {
  const ref = useRef<T>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !focusKey) return;
    const target = root.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focusKey)}"]`);
    if (!target) return;

    root.dataset.focusing = 'true';
    target.classList.add('pv-focus');
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });

    return () => {
      delete root.dataset.focusing;
      target.classList.remove('pv-focus');
    };
  }, [focusKey, reducedMotion]);

  return ref;
}
