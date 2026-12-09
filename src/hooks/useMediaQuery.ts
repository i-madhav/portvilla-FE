import { useEffect, useState } from 'react';

/**
 * Whether a media query matches, live. CSS should answer layout questions by
 * itself; this is for the behaviour JavaScript owns — a focus trap that only
 * applies while the sidebar is a drawer, a timer that respects reduced motion.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);

  return matches;
}
