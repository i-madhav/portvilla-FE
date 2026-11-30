import type { ReactNode } from 'react';
import { ButtonAnchor, Chip, type ChipTone } from '@shared-components/ui';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { initialsOf } from '@app/lib/format';
import { mediaUrl, type MediaVariant } from '@app/lib/media/mediaUrl';
import { cssVars } from '@app/lib/ui/cssVars';
import { pick, seeded } from '@app/lib/ui/seed';
import { useCountUp } from '../hooks/useCountUp';
import { capped, rise } from '../lib/composition';
import { COUNT_UP_MS, STAGGER_MS } from '../lib/motion';

/**
 * Shared furniture for the slide renderers. Anything a single template needs
 * alone stays in that template's file.
 *
 * Everything procedural here — covers, their marks, the monogram — is drawn from the
 * payload and seeded by an id, never randomised at render time, so a slide
 * looks the same on every device (plan §7, "data is the art").
 *
 * The list parts (`Pills`, `Highlights`) share two props: `max` caps what they
 * show and ends in "+N more", and `i` is the beat of the first item — each
 * item rises on its own beat after it.
 */

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="pv-eyebrow">{children}</p>;
}

/** Chips in a wrapping row, one beat each. */
export function Pills({ items, tone = 'default', max = Infinity, i }: {
  items: string[];
  tone?: ChipTone;
  max?: number;
  i: number;
}) {
  if (items.length === 0) return null;
  const { shown, more } = capped(items, max);

  return (
    <div className="pv-chips">
      {shown.map((item, index) => (
        <span key={`${item}-${index}`} {...rise(i + index)}><Chip tone={tone}>{item}</Chip></span>
      ))}
      {more > 0 ? <span {...rise(i + shown.length)}><MoreChip count={more} /></span> : null}
    </div>
  );
}

/** "+N more" after a capped list — every composition caps what it shows. */
export function MoreChip({ count }: { count: number }) {
  if (count <= 0) return null;
  return <Chip tone="muted"><span className="pv-tabular">+{count}</span> more</Chip>;
}

/**
 * Bulleted highlights, rendered as a plain list so screen readers announce it
 * as one. They reveal one per beat.
 */
export function Highlights({ items, max = Infinity, i }: { items: string[]; max?: number; i: number }) {
  if (items.length === 0) return null;
  const { shown, more } = capped(items, max);

  return (
    <ul className="pv-highlights">
      {shown.map((item, index) => (
        <li key={`${item}-${index}`} {...rise(i + index)}>{item}</li>
      ))}
      {more > 0 ? <li {...rise(i + shown.length, 'pv-highlights-more')}><MoreChip count={more} /></li> : null}
    </ul>
  );
}

/**
 * A start and an end in mono. With no end, "– now" only when the work is still
 * going: a finished stage with no end date is a point in time, not an open range.
 */
export function DateRange({ date, endDate, ongoing }: { date: string | null; endDate: string | null; ongoing: boolean }) {
  if (!date && !endDate) return null;
  return (
    <span className="pv-small pv-mono pv-tabular">
      {date ?? '—'}
      {endDate ? ` – ${endDate}` : date && ongoing ? ' – now' : ''}
    </span>
  );
}

export function SlideLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <ButtonAnchor href={href} target="_blank" rel="noopener noreferrer" iconEnd="external">
      {children}
    </ButtonAnchor>
  );
}

// ─── Choreography ────────────────────────────────────────────────────────────

/**
 * One line of the type layer's entrance. `i` is its place in the sequence;
 * CSS turns it into a 40ms-stagger delay, so the order on screen is the order
 * in the DOM and a composition never hand-writes a delay.
 */
export function Rise({ i, className, children }: { i: number; className?: string; children: ReactNode }) {
  return <div {...rise(i, className)}>{children}</div>;
}

/**
 * Where a work's story stands, as a row of segments that tick in one by one.
 *
 * On a stage slide the current segment fills over `--pv-t-settle`, so the
 * progress visibly travels from the previous part to this one; the parts
 * before it are already full. On the work slide `position` is 0: the arc only
 * announces how long the story is, since the agent has not started it yet.
 * It starts on the beat of the line it sits in (`--pv-i` is inherited).
 */
export function ArcProgress({ position, total }: { position: number; total: number }) {
  if (total < 1) return null;
  const label = position > 0 ? `Part ${position} of ${total}` : `A story in ${total} parts`;

  return (
    <div className="pv-arc" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-state={index < position - 1 ? 'done' : index === position - 1 ? 'current' : 'todo'}
          style={cssVars({ '--pv-k': index })}
        />
      ))}
    </div>
  );
}

/**
 * An owner-written value counting up from zero on the beat of its line — the
 * numeric part only, everything around it kept ("10M+", "5 MB", "8y").
 *
 * The moving digits are hidden from assistive technology and the final value
 * is announced once, so a screen reader never reads a number mid-count. The
 * caller sets `tabular-nums` on the container, so the width never jitters.
 */
export function CountUp({ value, i, label = value }: { value: string; i: number; label?: string }) {
  const shown = useCountUp(value, COUNT_UP_MS, i * STAGGER_MS);
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="pv-sr">{label}</span>
    </>
  );
}

// ─── The image seam (plan §12) ───────────────────────────────────────────────

type SlideImageSize = 'sm' | 'tile' | 'lg' | 'glyph';

const VARIANT_FOR_SIZE: Record<SlideImageSize, MediaVariant> = { sm: 's', glyph: 's', tile: 'm', lg: 'l' };

/**
 * Every image slot on a slide goes through here: `src ? image : fallback`.
 *
 * The fallback is required, because a slide with no media is the normal case
 * and each caller must say what it draws instead. An image that fails to load
 * falls back to the **same** art rather than leaving a hole — a CDN that is not
 * live yet, or a link that rotted, still leaves a designed slide.
 */
export function SlideImage({ src, alt, size, fallback }: {
  src: string | null;
  alt: string;
  size: SlideImageSize;
  fallback: ReactNode;
}) {
  const { showImage, onError } = useImageFallback(src);

  return (
    <div className="pv-slide-image" data-size={size}>
      {showImage && src ? (
        <img src={mediaUrl(src, VARIANT_FOR_SIZE[size])} alt={alt} loading="lazy" onError={onError} />
      ) : fallback}
    </div>
  );
}

// ─── Pointing (plan §15) ─────────────────────────────────────────────────────

/**
 * The ring the agent draws round an owner-drawn region of a screenshot. It
 * places itself from `--pv-hs-x/y/w/h` — percentages the parent sets on the
 * image's own box — so it lands on the region at any displayed size, and it
 * thins its stroke by `--pv-hs-scale` so zooming in never fattens the line.
 * Decorative: the region's label is the visible caption beside it.
 */
export function HotspotRing() {
  return <span className="pv-hotspot-ring" aria-hidden="true" />;
}

// ─── Generated art ───────────────────────────────────────────────────────────

const MARK_SHAPES = ['ring', 'dot', 'bar', 'square'] as const;

/**
 * A cover drawn from a seed: three soft radial fields and 3–7 geometric marks.
 * `marks` comes from the payload (a work's technology count), so a richer work
 * gets a busier cover — the art still says something true about the data.
 */
export function GeneratedCover({ seed, marks }: { seed: string; marks: number }) {
  const count = Math.min(7, Math.max(3, marks));
  const v = seeded(seed, 6 + count * 3);

  return (
    <div
      className="pv-cover-art"
      aria-hidden="true"
      style={cssVars({
        '--pv-seed-0': v[0], '--pv-seed-1': v[1], '--pv-seed-2': v[2],
        '--pv-seed-3': v[3], '--pv-seed-4': v[4], '--pv-seed-5': v[5],
      })}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="pv-cover-mark"
          data-shape={pick(MARK_SHAPES, v[6 + i * 3])}
          style={cssVars({ '--pv-mx': v[7 + i * 3], '--pv-my': v[8 + i * 3], '--pv-i': i })}
        />
      ))}
    </div>
  );
}

/**
 * The identity motif: two rings orbiting on the ground's own periods around
 * the owner's picture — or, when there is none (the normal case), around their
 * initials on the display step. The picture goes through `SlideImage`, so one
 * that fails to load falls back to the initials too.
 */
export function Monogram({ name, src = null }: { name: string; src?: string | null }) {
  return (
    <div className="pv-monogram" aria-hidden="true">
      <span className="pv-monogram-ring" data-ring="a" />
      <span className="pv-monogram-ring" data-ring="b" />
      <SlideImage src={src} alt="" size="glyph" fallback={<span className="pv-monogram-glyph">{initialsOf(name)}</span>} />
    </div>
  );
}
