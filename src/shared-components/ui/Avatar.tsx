import { initialsOf } from '@app/lib/format';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { pick, seeded } from '@app/lib/ui/seed';
import { useImageFallback } from '@app/hooks/useImageFallback';

export type AvatarSize = 'sm' | 'lg';

const TINTS = ['a', 'b', 'c'] as const;

export interface AvatarProps {
  /** Whose avatar: the initials come from here. */
  name: string;
  /** Their picture. Absent — the normal case — or failing to load, the initials stand in. */
  src?: string | null;
  /** Picks the tint, so the same person keeps the same one everywhere. Defaults to `name`. */
  seed?: string;
  /** `lg` (64px) beside a heading, `sm` (40px) in a byline. */
  size?: AvatarSize;
}

/**
 * A person or an entity as a picture, or as their initials on a tint chosen
 * by their own seed — so a row of people with no pictures still reads as
 * distinct people, and nothing is randomised at render time.
 *
 * Always decorative: every place an avatar appears prints the name beside it,
 * so the picture is hidden from assistive technology rather than announced twice.
 */
export function Avatar({ name, src = null, seed = name, size = 'lg' }: AvatarProps) {
  const { showImage, onError } = useImageFallback(src);

  return (
    <span className="pv-avatar" data-size={size} data-tint={pick(TINTS, seeded(seed, 1)[0])} aria-hidden="true">
      {showImage && src ? <img src={mediaUrl(src, 's')} alt="" loading="lazy" onError={onError} /> : initialsOf(name)}
    </span>
  );
}
