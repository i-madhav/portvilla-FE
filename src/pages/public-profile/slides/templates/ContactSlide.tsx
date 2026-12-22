import { ButtonAnchor, Icon } from '@shared-components/ui';
import type { ContactSlidePayload } from '@typings/slides';
import { initialsOf } from '@app/lib/format';
import { platformLabel } from '@app/lib/profile/options';
import { capped, rise, staggerSequence } from '../../lib/composition';
import { Eyebrow, MoreChip, Rise } from '../parts';

const MAX_LINKS = 8;

/**
 * Where to reach them (plan Appendix C): a centred stack — the booking link as
 * the one primary action, then one tile per link.
 *
 * A single soft violet ring pulses out from behind the primary action as it
 * arrives. Once, not on a loop: plan §7 lets nothing on a slide loop except
 * the ground. With no calendar there is no primary action and no pulse — the
 * figure is absent rather than pinned to a link it does not belong to.
 */
export function ContactSlide({ payload }: { payload: ContactSlidePayload }) {
  const { shown, more } = capped(payload.links, MAX_LINKS);
  const next = staggerSequence();

  return (
    <div className="pv-slide pv-contact">
      <div className="pv-slide-copy pv-contact-head">
        <Rise i={next()}><Eyebrow>Contact</Eyebrow></Rise>
        <Rise i={next()}><h2 className="pv-h2">Get in touch</h2></Rise>
      </div>

      {payload.calendarUrl ? (
        <Rise i={next()} className="pv-contact-primary">
          <span className="pv-contact-pulse" aria-hidden="true" />
          <ButtonAnchor href={payload.calendarUrl} target="_blank" rel="noopener noreferrer" variant="primary" size="lg" icon="calendar">
            Book a call
          </ButtonAnchor>
        </Rise>
      ) : null}

      {shown.length > 0 ? (
        <ul className="pv-contact-tiles">
          {shown.map((link, index) => (
            <li key={`${link.platform}-${index}`} {...rise(next())}>
              <a className="pv-link-tile pv-focusable" href={link.url} target="_blank" rel="noopener noreferrer">
                <span className="pv-contact-glyph pv-mono" aria-hidden="true">{initialsOf(link.platform)}</span>
                <span className="pv-contact-label">
                  <span className="pv-h3 pv-truncate" title={link.label || undefined}>{link.label || platformLabel(link.platform)}</span>
                  <span className="pv-eyebrow pv-truncate">{link.platform}</span>
                </span>
                <Icon name="external" size="sm" />
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}
