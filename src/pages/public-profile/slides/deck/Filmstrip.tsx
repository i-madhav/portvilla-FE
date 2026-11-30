import { useEffect, useRef } from 'react';
import { Chip } from '@shared-components/ui';
import type { PreviewSlideDto } from '@typings/profileApi';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import { SLIDE_TEMPLATE_LABELS, labelFor } from '@app/lib/profile/options';

/**
 * Every slide in catalog order, as a strip the owner can jump along. Each
 * entry says where it sits, what it is titled and which template draws it.
 *
 * Titles and template chips rather than miniature slides: a thumbnail is a
 * second live stage per slide, each with its own looping ground, to say what
 * the title already says.
 */
export function Filmstrip({ slides, index, onPick }: {
  slides: readonly PreviewSlideDto[];
  index: number;
  onPick: (index: number) => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();

  // Keep the current slide in view as the deck moves — by scrolling the strip
  // itself. `scrollIntoView` would also scroll the page, yanking an owner who
  // has scrolled away from the deck back to it on every autoplay step.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.children[index] as HTMLElement | undefined;
    if (!list || !item) return;
    const start = item.offsetLeft;
    const end = start + item.offsetWidth;
    const left = start < list.scrollLeft ? start : end > list.scrollLeft + list.clientWidth ? end - list.clientWidth : null;
    if (left !== null) list.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  }, [index, reduced]);

  return (
    <ol ref={listRef} className="pv-filmstrip" aria-label="Slides in the catalog">
      {slides.map((slide, i) => (
        <li key={slide.id}>
          <button
            type="button"
            className="pv-filmstrip-item pv-focusable"
            aria-current={i === index ? 'true' : undefined}
            onClick={() => onPick(i)}
          >
            <span className="pv-filmstrip-head">
              <span className="pv-small pv-mono pv-tabular">{String(i + 1).padStart(2, '0')}</span>
              <Chip tone={i === index ? 'accent' : 'default'}>{labelFor(SLIDE_TEMPLATE_LABELS, slide.template)}</Chip>
            </span>
            <span className="pv-filmstrip-title">{slide.title}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
