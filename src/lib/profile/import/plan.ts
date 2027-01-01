import type { ProfileDataResponseDto, ProfileSection, UpdateProfilePayload } from '@typings/profileApi';
import { platformLabel, titleCase } from '../options';
import { MAX_ENTRIES } from '../validation';
import { IDENTITY_FIELDS, IMPORTED_LISTS, READERS, type Found, type ImportedEntries, type ImportedKnowledge, type ImportedList } from './read';

// ─── What an import would change ─────────────────────────────────────────────
// Pure: the same import against the same profile gives the same plan. An import
// adds to what the owner wrote and never takes away. Where the two say different
// things about one item, the owner's stands unless they tick the change.

export interface PlanItem {
  id: string;
  section: ProfileSection;
  title: string;
  detail: string;
  source: string | null;
  /** `change`: the owner already has this one, and it would be updated. */
  kind: 'new' | 'change';
  /** What a change would replace, where one line can say it. */
  now?: string;
  /** Puts it into a payload. Applied in order, so later items see earlier ones. */
  apply: (payload: UpdateProfilePayload) => void;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const isBlank = (value: unknown) => value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

const DETAIL: { [K in ImportedList]: (entry: ImportedEntries[K]) => string } = {
  capabilities: (entry) => entry.description ?? '',
  works: (entry) => entry.tagline || entry.description,
  timeline: (entry) => [entry.date, entry.description].filter(Boolean).join(' · '),
  offerings: (entry) => [entry.price, entry.description].filter(Boolean).join(' · '),
  metrics: (entry) => entry.description ?? '',
  testimonials: (entry) => `“${entry.text}”`,
  team: (entry) => [entry.role, entry.bio].filter(Boolean).join(' · '),
  content: (entry) => entry.description || entry.url,
};

/** How the owner classed or ranked an entry. The file only fills these in where they are blank. */
const OWNERS_CALL: ReadonlySet<string> = new Set(['key', 'type', 'category', 'relationship', 'status', 'featured', 'highlighted', 'highlight']);

/** The owner's entry with what the import adds. Its key and its pictures stay. */
function mergeEntry<T extends object>(mine: T, found: T): T {
  const adds = Object.entries(found).filter(([field, value]) =>
    !isBlank(value) && (!OWNERS_CALL.has(field) || isBlank(mine[field as keyof T])));
  return { ...mine, ...Object.fromEntries(adds) };
}

function planList<K extends ImportedList>(profile: ProfileDataResponseDto, section: K, found: Found<ImportedEntries[K]>[]): PlanItem[] {
  type Entry = ImportedEntries[K];
  const mine = profile[section] as Entry[];
  const { nameOf } = READERS[section];

  return found.flatMap(({ entry, source }, index): PlanItem[] => {
    const at = mine.findIndex((other) => same(nameOf(other), nameOf(entry)));
    const next = at < 0 ? entry : mergeEntry(mine[at], entry);
    if (at >= 0 && JSON.stringify(next) === JSON.stringify(mine[at])) return []; // nothing new in it
    return [{
      id: `${section}:${index}`,
      section,
      title: nameOf(entry),
      detail: DETAIL[section](entry),
      source,
      kind: at < 0 ? 'new' : 'change',
      apply: (payload) => {
        const list = [...((payload[section] as Entry[] | undefined) ?? mine)];
        if (at < 0) list.push(next);
        else list[at] = next;
        (payload as Record<string, unknown>)[section] = list;
      },
    }];
  });
}

const FIELD_LABELS: Partial<Record<(typeof IDENTITY_FIELDS)[number], string>> = { tagline: 'In one line', bio: 'Short bio', foundedOrBorn: 'Since' };

function planIdentity(profile: ProfileDataResponseDto, identity: ImportedKnowledge['identity']): PlanItem[] {
  return IDENTITY_FIELDS.flatMap((field): PlanItem[] => {
    const value = identity[field];
    const now = profile.identity[field]?.trim();
    if (!value || value === now) return [];
    return [{
      id: `identity:${field}`,
      section: 'identity',
      title: FIELD_LABELS[field] ?? titleCase(field),
      detail: value,
      source: null,
      kind: now ? 'change' : 'new',
      now: now || undefined,
      apply: (payload) => { payload.identity = { ...payload.identity, [field]: value }; },
    }];
  });
}

const sameUrl = (a: string, b: string) => same(a.replace(/\/+$/, ''), b.replace(/\/+$/, ''));

function planSocial(profile: ProfileDataResponseDto, { links, bookingUrl }: ImportedKnowledge): PlanItem[] {
  const { social } = profile;
  const items = links
    .filter((link) => !social.links.some((mine) => sameUrl(mine.url, link.url)))
    .map((link, index): PlanItem => ({
      id: `social:${index}`,
      section: 'social',
      title: link.label || platformLabel(link.platform),
      detail: link.url,
      source: null,
      kind: 'new',
      apply: (payload) => { payload.social = { ...payload.social, links: [...(payload.social?.links ?? social.links), link] }; },
    }));
  if (bookingUrl && !sameUrl(social.calendarUrl ?? '', bookingUrl)) {
    items.push({
      id: 'social:booking', section: 'social', title: 'Booking link', detail: bookingUrl, source: null,
      kind: social.calendarUrl ? 'change' : 'new',
      now: social.calendarUrl ?? undefined,
      apply: (payload) => { payload.social = { ...payload.social, calendarUrl: bookingUrl }; },
    });
  }
  return items;
}

export function planImport(profile: ProfileDataResponseDto, knowledge: ImportedKnowledge): PlanItem[] {
  return [
    ...planIdentity(profile, knowledge.identity),
    ...IMPORTED_LISTS.flatMap((section) => planList(profile, section, knowledge.lists[section])),
    ...planSocial(profile, knowledge),
  ];
}

/** The PATCH that adds `items`. */
export function importPayload(items: readonly PlanItem[]): UpdateProfilePayload {
  const payload: UpdateProfilePayload = {};
  for (const item of items) item.apply(payload);
  return payload;
}

/** The first list the import would take past the API's limit, or null. */
export function overLimit(payload: UpdateProfilePayload): ProfileSection | null {
  return IMPORTED_LISTS.find((section) => (payload[section]?.length ?? 0) > MAX_ENTRIES) ?? null;
}
