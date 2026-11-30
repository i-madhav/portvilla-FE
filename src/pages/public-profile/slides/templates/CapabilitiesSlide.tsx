import { Meter } from '@shared-components/ui';
import type { CapabilitiesSlidePayload } from '@typings/slides';
import { CapabilityProficiency } from '@typings/profileApi';
import { PROFICIENCY_LABELS } from '@app/lib/profile/options';
import { capped, rise, staggerSequence } from '../../lib/composition';
import { CountUp, Eyebrow, MoreChip, Rise } from '../parts';

type Capability = CapabilitiesSlidePayload['items'][number];

const MAX_ITEMS = 24;

/** Two or three categories read as columns; one, or more than three, as a single grid. */
const MIN_COLUMNS = 2;
const MAX_COLUMNS = 3;

/** How full the meter is for each proficiency — thirds, so the steps read as steps. */
const PROFICIENCY_LEVEL: Record<CapabilityProficiency, number> = {
  [CapabilityProficiency.Familiar]: 1 / 3,
  [CapabilityProficiency.Proficient]: 2 / 3,
  [CapabilityProficiency.Expert]: 1,
};

function isProficiency(value: string | null): value is CapabilityProficiency {
  return value !== null && Object.hasOwn(PROFICIENCY_LEVEL, value);
}

interface Column {
  /** Null in the single-grid layout, which has no column heads. */
  heading: string | null;
  items: Capability[];
}

/**
 * Groups the shown items into category columns when there are two or three
 * categories, so the categories are the composition. Otherwise one unheaded
 * grid: a single column head says nothing, and four or more squeeze each
 * column below a readable name.
 */
function toColumns(items: Capability[]): Column[] {
  const groups = new Map<string, Capability[]>();
  for (const item of items) {
    const category = item.category?.trim() || 'Other';
    groups.set(category, [...(groups.get(category) ?? []), item]);
  }

  if (groups.size < MIN_COLUMNS || groups.size > MAX_COLUMNS) return [{ heading: null, items }];
  return [...groups].map(([heading, grouped]) => ({ heading, items: grouped }));
}

/**
 * What they can do (plan Appendix C): category columns, each item's meter
 * filling to its proficiency and its years counting up.
 *
 * The entrance is column-major — the eyebrow, then every column head, then the
 * items one column at a time — so the eye reads down a category before it
 * moves across. The meters use the shared `Meter` primitive; its fill is the
 * one violet thing per row, which keeps two dozen items inside the accent
 * budget where the old accent pills did not.
 *
 * Each item carries its key as `data-focus-key`, so the agent can light one
 * ("how good are they at React?") without the slide changing (plan §15).
 */
export function CapabilitiesSlide({ payload }: { payload: CapabilitiesSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_ITEMS);
  const columns = toColumns(shown);
  const next = staggerSequence();

  const eyebrowAt = next();
  const headAt = columns.map((column) => (column.heading ? next() : null));
  const itemsAt = columns.map((column) => next(column.items.length));

  return (
    <div className="pv-slide pv-capabilities">
      <Rise i={eyebrowAt}><Eyebrow>Capabilities</Eyebrow></Rise>

      <div className="pv-capability-columns" data-columns={columns.length}>
        {columns.map((column, c) => (
          <div key={column.heading ?? 'all'} className="pv-capability-column">
            {column.heading ? (
              <Rise i={headAt[c] ?? eyebrowAt}><h3 className="pv-eyebrow">{column.heading}</h3></Rise>
            ) : null}
            <ul className="pv-capability-list">
              {column.items.map((item, index) => (
                <li key={item.key} data-focus-key={item.key} {...rise(itemsAt[c] + index, 'pv-capability')}>
                  <CapabilityItem item={item} i={itemsAt[c] + index} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}

/**
 * Name, proficiency and years on one line, the meter under them. Each figure
 * exists only when its field does: no proficiency, no meter.
 */
function CapabilityItem({ item, i }: { item: Capability; i: number }) {
  const proficiency = isProficiency(item.proficiency) ? item.proficiency : null;

  return (
    <>
      <div className="pv-capability-head">
        <span className="pv-h3">{item.name}</span>
        <span className="pv-capability-meta pv-small pv-mono pv-tabular">
          {proficiency ? <span>{PROFICIENCY_LABELS[proficiency]}</span> : null}
          {item.yearsOfExperience !== null ? (
            <span><CountUp value={`${item.yearsOfExperience}y`} i={i} label={`${item.yearsOfExperience} years`} /></span>
          ) : null}
        </span>
      </div>
      {proficiency ? <Meter value={PROFICIENCY_LEVEL[proficiency]} label={`${item.name}: ${PROFICIENCY_LABELS[proficiency]}`} /> : null}
    </>
  );
}
