import type { MetricsSlidePayload } from '@typings/slides';
import { capped, rise, staggerSequence } from '../../lib/composition';
import { CountUp, Eyebrow, MoreChip, Rise } from '../parts';

type Metric = MetricsSlidePayload['items'][number];

/** Six fill a 3×2 grid; a seventh number would be a table, not a slide. */
const MAX_TILES = 6;

/**
 * The two data hues, in a fixed order. Teal and moss appear on this slide and
 * nowhere else in the product (plan §7): here they are data graphics.
 */
const DATA_WASHES = ['teal', 'moss'] as const;
type Wash = (typeof DATA_WASHES)[number] | 'none';

/**
 * Colour follows the category, never the tile's position: the first category
 * the owner used is teal, the second moss, whatever the order on screen. A
 * third category — or an uncategorised tile beside categorised ones — gets no
 * hue rather than a generated one. With no categories at all, every tile
 * shares the first hue: one group, one colour.
 */
function washFor(items: Metric[]): (item: Metric) => Wash {
  const categories = [...new Set(items.map((item) => item.category).filter((category): category is string => Boolean(category)))];
  if (categories.length === 0) return () => DATA_WASHES[0];
  return (item) => DATA_WASHES[categories.indexOf(item.category ?? '')] ?? 'none';
}

/**
 * The numbers (plan Appendix C): stat tiles, 2×2 or 3×2, each value counting
 * up from zero with its unit kept as written ("5 MB", "99.9%"). The tiles are
 * the art — there is no chart, because a handful of headline numbers is a row
 * of stat tiles, not a plot.
 *
 * The entrance is eyebrow → tiles → labels: each tile rises with its value
 * already counting, then the labels settle in the same order. A tile's
 * category is printed beside a key mark in the tile's hue, so the colour is
 * never the only thing that says which group a number belongs to. Values and
 * labels stay in ink; only the wash and the mark carry the hue.
 */
export function MetricsSlide({ payload }: { payload: MetricsSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_TILES);
  const wash = washFor(shown);
  const next = staggerSequence();

  const eyebrowAt = next();
  const tilesAt = next(shown.length);
  const labelsAt = next(shown.length);

  return (
    <div className="pv-slide">
      <Rise i={eyebrowAt}><Eyebrow>By the numbers</Eyebrow></Rise>

      <dl className="pv-stat-tiles" data-count={shown.length}>
        {shown.map((item, k) => (
          <div key={item.key} {...rise(tilesAt + k, 'pv-stat-tile')} data-wash={wash(item)}>
            <dt {...rise(labelsAt + k, 'pv-stat-label')}>{item.label}</dt>
            <dd className="pv-stat-value pv-tabular">
              <CountUp value={item.value} i={tilesAt + k} />
            </dd>
            {item.description ? <dd {...rise(labelsAt + k, 'pv-small pv-clamp-2')}>{item.description}</dd> : null}
            {item.category ? <dd {...rise(labelsAt + k, 'pv-stat-key pv-eyebrow')}>{item.category}</dd> : null}
          </div>
        ))}
      </dl>

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}
