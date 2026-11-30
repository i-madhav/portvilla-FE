import type { ReactNode } from 'react';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { useImageFallback } from '@app/hooks/useImageFallback';

/**
 * The profile picture inside a small mark (the agent card, the rail's account
 * row), or the mark's own fallback — an initial — when there is none or it
 * fails to load, so an unreachable CDN never leaves a broken frame.
 *
 * Asks for the `t` variant (128px): the marks are at most 48px, and `t` is
 * the one size every image kind has.
 */
export function MarkImage({ src, fallback }: { src: string | null; fallback: ReactNode }) {
  const { showImage, onError } = useImageFallback(src);
  return showImage && src ? <img src={mediaUrl(src, 't')} alt="" onError={onError} /> : <>{fallback}</>;
}
