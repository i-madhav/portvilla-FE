import type { MediaSlidePayload } from '@typings/slides';
import { capped } from '../../lib/composition';
import { Eyebrow, GeneratedCover, MoreChip, Rise, SlideImage } from '../parts';

/** Six fill two rows of three; more would shrink every image below a glance. */
const MAX_IMAGES = 6;

/**
 * The gallery (plan §14, Phase 10): a grid of the owner's images with their
 * captions, rising in order. An image that will not load draws art
 * seeded by its own key, so a gallery never has a broken frame in it.
 */
export function MediaSlide({ payload }: { payload: MediaSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_IMAGES);

  return (
    <div className="pv-slide">
      <Rise i={0}><Eyebrow>Gallery</Eyebrow></Rise>
      <ul className="pv-slide-gallery">
        {shown.map((item, index) => (
          <li key={item.key}>
            <Rise i={index + 1} className="pv-slide-figure">
              <SlideImage src={item.url} alt={item.caption ?? ''} size="tile" fallback={<GeneratedCover seed={item.key} marks={3} />} />
              {item.caption ? <span className="pv-small pv-truncate">{item.caption}</span> : null}
            </Rise>
          </li>
        ))}
      </ul>
      {more > 0 ? <Rise i={shown.length + 1}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}
