import { useMediaQuery } from './useMediaQuery';

/**
 * The visitor's reduced-motion preference, live.
 *
 * CSS handles almost every case by name in its own `@media` block. This hook is
 * for the motion JavaScript drives — a number counting up, an autoplay timer —
 * where there is no stylesheet to switch it off.
 */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
