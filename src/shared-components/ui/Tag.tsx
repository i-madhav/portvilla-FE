import type { ReactNode } from 'react';

export type TagTone = 'neutral' | 'accent' | 'info' | 'success' | 'live';

/** Tones that carry their hue as a dot, because the hue fails as 12px text. */
const DOT_TONES: ReadonlySet<TagTone> = new Set(['info', 'success', 'live']);

export interface TagProps {
  tone?: TagTone;
  children: ReactNode;
  title?: string;
}

/**
 * A status — "Live", "Indexing", "Password". For a value the owner entered
 * (a skill, a technology) or one they can remove, use `Chip`.
 */
export function Tag({ tone = 'neutral', children, title }: TagProps) {
  return (
    <span className="pv-tag" data-tone={tone} title={title}>
      {DOT_TONES.has(tone) ? <span className="pv-tag-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
