import type { TimelineSlidePayload } from '@typings/slides';
import { cssVars } from '@app/lib/ui/cssVars';
import { capped, staggerSequence } from '../../lib/composition';
import { Eyebrow, MoreChip, Rise } from '../parts';

const MAX_ENTRIES = 12;

/**
 * How it got here (plan Appendix C): dates in mono on the left, a rail that
 * draws itself down the middle, the entries on the right.
 *
 * The rail is one SVG path animated on `stroke-dashoffset` and nothing else —
 * the only property the design guide lets an SVG stroke animate. `pathLength`
 * is 1, so the dash maths does not depend on how tall the list turns out.
 * Each node pops on its entry's beat; highlighted entries get the accent node
 * and an accent date, a filled node rather than colour alone. Each entry is a
 * focus target by its key (plan §15).
 */
export function TimelineSlide({ payload }: { payload: TimelineSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_ENTRIES);
  const next = staggerSequence();
  const eyebrowAt = next();
  const railAt = next();
  const entriesAt = next(shown.length);

  return (
    <div className="pv-slide pv-timeline">
      <Rise i={eyebrowAt}><Eyebrow>Timeline</Eyebrow></Rise>

      <div className="pv-timeline-body">
        <svg
          className="pv-timeline-rail"
          viewBox="0 0 2 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
          style={cssVars({ '--pv-i': railAt })}
        >
          <path d="M1 0V100" pathLength={1} />
        </svg>

        <ol className="pv-timeline-list">
          {shown.map((item, index) => (
            <li key={item.key} className="pv-timeline-entry" data-focus-key={item.key} data-highlight={item.highlight ? 'true' : 'false'}>
              <span className="pv-timeline-node" style={cssVars({ '--pv-i': entriesAt + index })} />
              <Rise i={entriesAt + index} className="pv-timeline-date">
                <span className="pv-small pv-mono pv-tabular">
                  {item.endDate ? `${item.date} – ${item.endDate}` : item.date}
                </span>
              </Rise>
              <Rise i={entriesAt + index} className="pv-timeline-copy">
                <span className="pv-h3">
                  {item.label}
                  {item.organization ? <span className="pv-small"> · {item.organization}</span> : null}
                </span>
                {item.description ? <p className="pv-small pv-clamp-2">{item.description}</p> : null}
              </Rise>
            </li>
          ))}
        </ol>
      </div>

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}
