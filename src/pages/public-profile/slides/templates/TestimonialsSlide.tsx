import { Avatar } from '@shared-components/ui';
import type { TestimonialsSlidePayload } from '@typings/slides';
import { RELATIONSHIP_LABELS, labelFor } from '@app/lib/profile/options';
import { cssVars } from '@app/lib/ui/cssVars';
import { useAutoAdvance } from '@app/hooks/useAutoAdvance';
import { dwellFor, type DwellConfig } from '@app/lib/ui/dwell';
import { capped, rise } from '../../lib/composition';
import { MoreChip, Rise } from '../parts';

type Testimonial = TestimonialsSlidePayload['items'][number];

const MAX_QUOTES = 6;

/**
 * How long a quote stays: long enough to read at an unhurried pace (about
 * 200 words a minute) plus a beat to take in who said it, within bounds so a
 * one-liner does not flash past and a paragraph does not stall the slide.
 */
const DWELL: DwellConfig = { baseMs: 2500, perWordMs: 300, minMs: 4000, maxMs: 12000 };

/** Featured quotes first, each group in the owner's order. */
function featuredFirst(items: Testimonial[]): Testimonial[] {
  return [...items.filter((item) => item.featured), ...items.filter((item) => !item.featured)];
}

/**
 * What people say (plan Appendix C): one quote at a time under a large, faint
 * quotation mark, crossfading to the next after a dwell set by its length —
 * featured quotes first. It pauses while the visitor hovers or focuses it,
 * stops for good once they pick a quote with the dots, and plays through once
 * rather than looping. Under reduced motion it never advances on its own.
 *
 * Every quote sits in the same grid cell, so the slide is as tall as its
 * longest quote from the first frame and never jumps between them. Only the
 * current one is visible and exposed to assistive technology; its text and
 * byline rise each time it becomes current.
 */
export function TestimonialsSlide({ payload }: { payload: TestimonialsSlidePayload }) {
  const { shown, more } = capped(featuredFirst(payload.items), MAX_QUOTES);
  const { index, goTo, pauseProps } = useAutoAdvance(shown.length, (at) => dwellFor(shown[at]?.text ?? '', DWELL));

  return (
    <div className="pv-slide pv-testimonials" {...pauseProps}>
      <QuoteGlyph />

      <div className="pv-testimonial-deck">
        {shown.map((item, k) => (
          <Quote key={item.key} item={item} current={k === index} />
        ))}
      </div>

      {shown.length > 1 || more > 0 ? (
        <Rise i={3} className="pv-testimonial-nav">
          {shown.length > 1 ? (
            <div className="pv-testimonial-dots" role="group" aria-label="Choose a testimonial">
              {shown.map((item, k) => (
                <button
                  key={item.key}
                  type="button"
                  className="pv-testimonial-dot pv-focusable"
                  aria-label={`Testimonial ${k + 1} of ${shown.length}, from ${item.author}`}
                  aria-current={k === index ? 'true' : undefined}
                  onClick={() => goTo(k)}
                />
              ))}
            </div>
          ) : null}
          <MoreChip count={more} />
        </Rise>
      ) : null}
    </div>
  );
}

/**
 * The no-media motif: an opening quotation mark, drawn rather than typed. The
 * typeface's own mark is a sliver even on the largest type step, and the spec
 * wants a large, faint glyph — so it is slide art sized by a token, like the
 * monogram, not text on an eighth type size.
 */
function QuoteGlyph() {
  return (
    <svg {...rise(0, 'pv-testimonial-glyph')} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M18 7h-3l-2 4v6h6v-6h-3l2-4ZM10 7H7l-2 4v6h6v-6H8l2-4Z" />
    </svg>
  );
}

/**
 * One quote and its byline. The lines carry their beat (`--pv-i`) but rise
 * only while the quote is current, so a quote the visitor steps back to
 * replays its entrance instead of appearing already settled.
 */
function Quote({ item, current }: { item: Testimonial; current: boolean }) {
  const byline = [item.role, item.organization, labelFor(RELATIONSHIP_LABELS, item.relationship)].filter(Boolean).join(' · ');

  return (
    <figure className="pv-testimonial" data-current={current ? 'true' : 'false'} aria-hidden={current ? undefined : true}>
      <blockquote className="pv-testimonial-line pv-lede" style={cssVars({ '--pv-i': 1 })}>{item.text}</blockquote>
      <figcaption className="pv-testimonial-line pv-testimonial-by" style={cssVars({ '--pv-i': 2 })}>
        <Avatar name={item.author} src={item.avatarUrl} seed={item.key} size="sm" />
        <span className="pv-slide-copy">
          <span className="pv-h3">{item.author}</span>
          <span className="pv-small">{byline}</span>
        </span>
      </figcaption>
    </figure>
  );
}
