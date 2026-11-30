import { Chip, Icon } from '@shared-components/ui';
import type { OfferingsSlidePayload } from '@typings/slides';
import { initialsOf } from '@app/lib/format';
import { beatsFor, capped, rise, staggerSequence } from '../../lib/composition';
import { Eyebrow, MoreChip, Rise, SlideLink } from '../parts';

type Offering = OfferingsSlidePayload['items'][number];

const MAX_PLANS = 4;
const MAX_FEATURES = 5;

/**
 * What they sell (plan Appendix C): plans as cards — in one row up to three,
 * two by two for four, stacked on a phone.
 *
 * Cards rise one per beat; then the feature rows tick in *across* the cards —
 * every plan's first feature together, then every second — so comparing plans
 * row by row is how the slide reads, and four plans of five features still
 * land inside six beats. The highlighted plan lifts once it has arrived, and
 * says so in words as well as in its border.
 *
 * Tags are left off: the plan's name, price and features are the comparison,
 * and a chip row under each would compete with the feature list.
 */
export function OfferingsSlide({ payload }: { payload: OfferingsSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_PLANS);
  const next = staggerSequence();

  const eyebrowAt = next();
  const cardsAt = next(shown.length);
  const featuresAt = next(Math.max(0, ...shown.map((plan) => beatsFor(plan.features.length, MAX_FEATURES))));

  return (
    <div className="pv-slide">
      <Rise i={eyebrowAt}><Eyebrow>Offerings</Eyebrow></Rise>

      <ul className="pv-offerings" data-count={shown.length}>
        {shown.map((plan, k) => (
          <li key={plan.key} {...rise(cardsAt + k, 'pv-offering')} data-highlight={plan.highlighted ? 'true' : 'false'}>
            <OfferingCard plan={plan} featuresAt={featuresAt} />
          </li>
        ))}
      </ul>

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}

function OfferingCard({ plan, featuresAt }: { plan: Offering; featuresAt: number }) {
  const { shown, more } = capped(plan.features, MAX_FEATURES);

  return (
    <>
      {/* The no-media motif: the plan's initial, large and faint, in the corner. */}
      <span className="pv-offering-glyph" aria-hidden="true">{initialsOf(plan.name).charAt(0)}</span>

      <div className="pv-slide-copy">
        <h3 className="pv-h3">{plan.name}</h3>
        {plan.price ? <p className="pv-offering-price pv-tabular">{plan.price}</p> : null}
      </div>

      {plan.highlighted ? <Chip tone="accent" icon="spark">Recommended</Chip> : null}
      <p className="pv-small pv-clamp-2">{plan.description}</p>

      {shown.length > 0 ? (
        <ul className="pv-offering-features">
          {shown.map((feature, row) => (
            <li key={`${feature}-${row}`} {...rise(featuresAt + row, 'pv-offering-feature')}>
              <Icon name="check" size="sm" />
              <span>{feature}</span>
            </li>
          ))}
          {more > 0 ? <li {...rise(featuresAt + shown.length)}><MoreChip count={more} /></li> : null}
        </ul>
      ) : null}

      {plan.cta ? <div className="pv-offering-cta"><SlideLink href={plan.cta.url}>{plan.cta.label}</SlideLink></div> : null}
    </>
  );
}
