import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * The visitor's reduced-motion preference, live.
 *
 * CSS handles almost every case by name in its own `@media` block. This hook is
 * for the motion JavaScript drives — a number counting up, an autoplay timer —
 * where there is no stylesheet to switch it off.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia(QUERY).matches);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return reduced;
}
