import { Icon, type IconName } from '@shared-components/ui';
import type { ContentSlidePayload } from '@typings/slides';
import { ContentType } from '@typings/profileApi';
import { CONTENT_TYPE_LABELS, labelFor } from '@app/lib/profile/options';
import { capped, rise, staggerSequence } from '../../lib/composition';
import { Eyebrow, MoreChip, Rise, SlideImage } from '../parts';

type ContentItem = ContentSlidePayload['items'][number];

const MAX_ITEMS = 8;
const MAX_TAGS = 3;

/** The tile a piece of content shows when it has no thumbnail — the normal case. */
const TYPE_ICONS: Record<ContentType, IconName> = {
  [ContentType.Blog]: 'file',
  [ContentType.Talk]: 'mic',
  [ContentType.Paper]: 'library',
  [ContentType.Video]: 'play',
  [ContentType.Podcast]: 'activity',
  [ContentType.Course]: 'layers',
  [ContentType.Other]: 'link',
};

function iconFor(type: string): IconName {
  return Object.hasOwn(TYPE_ICONS, type) ? TYPE_ICONS[type as ContentType] : TYPE_ICONS[ContentType.Other];
}

/**
 * What they have written and said (plan Appendix C): one card per piece, each
 * a link out. The card's tile is the thumbnail when there is one, otherwise
 * the icon for its type — so a list of talks and posts reads by type at a
 * glance. Dates are mono; featured pieces get the accent tile.
 *
 * Cards rise one per beat after the eyebrow. Descriptions are left off: eight
 * cards with a paragraph each is a page, not a slide.
 */
export function ContentSlide({ payload }: { payload: ContentSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_ITEMS);
  const next = staggerSequence();

  return (
    <div className="pv-slide">
      <Rise i={next()}><Eyebrow>Writing and talks</Eyebrow></Rise>

      <ul className="pv-content-list">
        {shown.map((item) => (
          <li key={item.key} {...rise(next())}>
            <ContentCard item={item} />
          </li>
        ))}
      </ul>

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}

function ContentCard({ item }: { item: ContentItem }) {
  const tags = item.tags.slice(0, MAX_TAGS).join(' · ');

  return (
    <a className="pv-link-tile pv-content-card pv-focusable" href={item.url} target="_blank" rel="noopener noreferrer">
      <SlideImage
        src={item.thumbnailUrl}
        alt=""
        size="sm"
        fallback={(
          <span className="pv-content-icon" data-featured={item.featured ? 'true' : 'false'}>
            <Icon name={iconFor(item.type)} size="lg" />
          </span>
        )}
      />
      <span className="pv-content-copy">
        <span className="pv-content-meta">
          <span className="pv-eyebrow">{labelFor(CONTENT_TYPE_LABELS, item.type)}</span>
          {item.date ? <span className="pv-small pv-mono pv-tabular">{item.date}</span> : null}
        </span>
        <span className="pv-h3 pv-clamp-2">{item.title}</span>
        {tags ? <span className="pv-small pv-mono pv-truncate">{tags}</span> : null}
      </span>
      <Icon name="external" size="sm" />
    </a>
  );
}
