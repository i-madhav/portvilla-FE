import { useState } from 'react';

/**
 * `src ? image : fallback`, where an image that fails to load counts as no
 * image. Every image slot that has designed art to fall back to — a slide's
 * `SlideImage`, an `Avatar` — reads this, so a CDN that is not live yet or a
 * link that rotted leaves the fallback rather than a broken frame.
 *
 * The failure is remembered per URL: a new `src` gets its own chance to load.
 */
export function useImageFallback(src: string | null | undefined): { showImage: boolean; onError: () => void } {
  const [failed, setFailed] = useState<string | null>(null);

  return {
    showImage: Boolean(src) && failed !== src,
    onError: () => setFailed(src ?? null),
  };
}
