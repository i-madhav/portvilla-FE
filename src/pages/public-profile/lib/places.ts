import type { EntityType, PublicProfileDto, WorkEntryDto } from '@typings/profileApi';
import type { IncomingSlide } from '@typings/slides';
import { hotspotFocusKey } from '@typings/slides';
import { formatMonth } from '@app/lib/format';
import { platformLabel } from '@app/lib/profile/options';

// ─── Places ──────────────────────────────────────────────────────────────────
// The visitor's page has no slides. What an owner saved becomes a few places the
// orb can be brought to. A place has the id of the slide the agent would show
// (`SlideId` in the backend), and its spots are that slide's focus keys, so the
// visitor's hand and the agent's voice open the same thing.

/** Something in a place the orb can be set down on. */
export interface Spot {
  key: string;
  /** What is said there, or null when its own words say it all. */
  line: string | null;
}

/** One sentence of a place's telling, and the spot the orb goes to for it. */
export interface Line {
  text: string;
  spot: string | null;
}

export interface Picture {
  key: string;
  url: string;
  alt: string;
  /** Areas the owner marked, in percent of the image. */
  marks: { key: string; label: string; x: number; y: number; w: number; h: number }[];
}

export interface Figure {
  key: string;
  /** The words set large: a number, a price, or a name when there is neither. */
  value: string;
  label: string;
  details: string[];
  /** "7 in 10" and "70%" can be shown as people; most figures cannot. */
  outOfTen: number | null;
  href: string | null;
}

export interface Stop {
  key: string;
  when: string;
  label: string;
  note: string | null;
}

export interface Quote {
  key: string;
  text: string;
  author: string;
  role: string | null;
}

export interface Word {
  key: string;
  text: string;
  note: string | null;
  image: string | null;
  href: string | null;
  /** Another place this word opens. */
  opens: string | null;
}

export interface Ring {
  key: string;
  label: string;
  note: string | null;
  href: string;
}

interface PlaceBase {
  /** The id of the slide this place stands for. */
  id: string;
  /** What its light is called. */
  name: string;
  lines: Line[];
  spots: Spot[];
}

export type Place = PlaceBase & (
  | { kind: 'object'; pictures: Picture[]; points: { key: string; text: string }[]; href: string | null }
  | { kind: 'figures'; figures: Figure[] }
  | { kind: 'road'; stops: Stop[] }
  | { kind: 'voices'; quotes: Quote[] }
  | { kind: 'words'; words: Word[] }
  | { kind: 'meet'; rings: Ring[] }
  | { kind: 'name'; tagline: string | null; facts: string[] }
);

export interface Portfolio {
  /** Every place the agent can open, by slide id. */
  places: ReadonlyMap<string, Place>;
  /** The few with a light of their own, in the order the orb leads. */
  lights: Place[];
  /** What the owner is called in a sentence. */
  owner: string;
}

const MAX_LIGHTS = 6;
/** With more works than this, the rest share one light. */
const OWN_LIGHT_WORKS = 2;
/** The ring that opens the owner's booking page. */
export const BOOKING_RING = 'calendar';

const MAX = { pictures: 6, points: 4, figures: 5, stops: 6, quotes: 4, words: 12, rings: 5 } as const;
/** One caption: what can be read while it is said. */
const MAX_LINE = 150;

/** What each section's light is called. A person is good at things; a product does them. */
const LIGHT_NAMES: Record<EntityType, Record<'capabilities' | 'timeline' | 'team', string>> = {
  individual: { capabilities: 'Good at', timeline: 'The road here', team: 'The people' },
  company: { capabilities: 'What we do', timeline: 'The road here', team: 'The people' },
  product: { capabilities: 'What it does', timeline: 'How it grew', team: 'Who makes it' },
  organization: { capabilities: 'What we do', timeline: 'The road here', team: 'The people' },
};

/** The order the orb leads in, after the works. Mirrors `SECTION_ORDER` in the backend's projector. */
const LEAD_ORDER: Record<EntityType, string[]> = {
  individual: ['works', 'metrics', 'timeline', 'capabilities', 'testimonials', 'offerings', 'content', 'media', 'team'],
  company: ['offerings', 'works', 'metrics', 'testimonials', 'media', 'team', 'capabilities', 'timeline', 'content'],
  organization: ['offerings', 'works', 'metrics', 'testimonials', 'media', 'team', 'capabilities', 'timeline', 'content'],
  product: ['capabilities', 'works', 'metrics', 'offerings', 'testimonials', 'media', 'timeline', 'team', 'content'],
};

const MORE_WORKS = 'works';

const clean = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim() || null;

/** The first sentence, or as much of it as one caption holds, cut between words. */
export function firstSentence(text: string | null | undefined): string | null {
  const whole = clean(text);
  if (!whole) return null;
  const sentence = /^.*?[.!?…](?=\s|$)/.exec(whole)?.[0] ?? whole;
  if (sentence.length <= MAX_LINE) return sentence;
  return `${sentence.slice(0, sentence.lastIndexOf(' ', MAX_LINE)).replace(/[,;:\s]+$/, '')}…`;
}

const line = (text: string | null, spot: string | null = null): Line[] => (text ? [{ text, spot }] : []);

/** "7 in 10", "7 of 10", "70%": a share that ten lights show exactly. Anything else is not rounded to fit. */
export function outOfTen(value: string): number | null {
  const share = /^\s*(\d{1,2})\s*(?:in|of|out of|\/)\s*10\s*$/i.exec(value);
  if (share) return Number(share[1]) <= 10 ? Number(share[1]) : null;
  const percent = /^\s*(\d{1,3})\s*%\s*$/.exec(value);
  const tenths = percent ? Number(percent[1]) / 10 : NaN;
  return Number.isInteger(tenths) && tenths <= 10 ? tenths : null;
}

function workPlace(work: WorkEntryDto): Place {
  const id = `work:${work.key ?? work.name}`;
  const shots = work.screenshots.filter((shot) => shot.url);
  const pictures: Picture[] = [
    ...shots.map((shot, i) => ({
      key: shot.key ?? `shot-${i}`,
      url: shot.url,
      alt: shot.caption?.trim() || `${work.name}, screenshot ${i + 1}`,
      marks: (shot.hotspots ?? []).map((mark, m) => ({
        key: shot.key && mark.key ? hotspotFocusKey(shot.key, mark.key) : `mark-${i}-${m}`,
        label: mark.label, x: mark.x, y: mark.y, w: mark.w, h: mark.h,
      })),
    })),
    ...(work.coverImage ? [{ key: 'cover', url: work.coverImage, alt: work.name, marks: [] }] : []),
  ].slice(0, MAX.pictures);
  const points = work.highlights.map(clean).filter((text): text is string => text !== null)
    .slice(0, MAX.points).map((text, i) => ({ key: `point-${i}`, text }));

  const opening = firstSentence(work.tagline) ?? firstSentence(work.description) ?? work.name;
  // With pictures the points are said; without, they are what there is to see.
  const telling = pictures.length > 0
    ? pictures.slice(1, 3).flatMap((picture) => (picture.key === 'cover' ? [] : line(picture.alt.startsWith(work.name) ? null : picture.alt, picture.key)))
    : points.map((point) => ({ text: point.text, spot: point.key }));

  return {
    id, kind: 'object', name: work.name, pictures, points, href: work.url,
    lines: [...line(opening, pictures[0]?.key ?? null), ...telling],
    spots: [
      ...pictures.map((picture) => ({ key: picture.key, line: firstSentence(picture.alt) })),
      ...pictures.flatMap((picture) => picture.marks.map((mark) => ({ key: mark.key, line: mark.label }))),
      ...points.map((point) => ({ key: point.key, line: null })),
    ],
  };
}

/** A work the owner told in stages gets a road of its own, opened by the agent. */
function storyPlace(work: WorkEntryDto): Place | null {
  if (work.stages.length === 0) return null;
  const stops = work.stages.slice(0, MAX.stops).map((stage, i) => ({
    key: stage.key ?? `stage-${i}`, when: stage.label, label: '', note: stage.date ? formatMonth(stage.date) : null,
  }));
  const spots = work.stages.slice(0, MAX.stops).map((stage, i) => ({ key: stops[i].key, line: firstSentence(stage.summary) }));
  return {
    id: storyId(work.key ?? work.name), kind: 'road', name: work.name, stops, spots,
    lines: spots.flatMap((spot) => line(spot.line, spot.key)),
  };
}

const storyId = (workKey: string) => `work:${workKey}:story`;

export function buildPortfolio(profile: PublicProfileDto): Portfolio {
  const { identity, social } = profile;
  const { entityType } = identity;
  const owner = entityType === 'individual' ? identity.name.trim().split(/\s+/)[0] || profile.username : identity.name || profile.username;
  const names = LIGHT_NAMES[entityType];
  const sections = new Map<string, Place>();
  const add = (section: string, place: Place | null) => { if (place) sections.set(section, place); };

  if (profile.metrics.length > 0) {
    const figures = profile.metrics.slice(0, MAX.figures).map((metric, i): Figure => ({
      key: metric.key ?? `metric-${i}`, value: metric.value, label: metric.label, details: [], outOfTen: outOfTen(metric.value), href: null,
    }));
    const spots = figures.map((figure, i) => ({ key: figure.key, line: firstSentence(profile.metrics[i].description) }));
    add('metrics', { id: 'metrics', kind: 'figures', name: 'The numbers', figures, spots, lines: spots.slice(0, 3).map((spot, i) => ({ spot: spot.key, text: spot.line ?? `${figures[i].value} ${figures[i].label}` })) });
  }

  if (profile.offerings.length > 0) {
    const figures = profile.offerings.slice(0, MAX.figures).map((offer, i): Figure => ({
      key: offer.key ?? `offer-${i}`, value: offer.price || offer.name, label: offer.price ? offer.name : '', details: offer.features.slice(0, 4), outOfTen: null, href: offer.cta?.url ?? null,
    }));
    const spots = figures.map((figure, i) => ({ key: figure.key, line: firstSentence(profile.offerings[i].description) }));
    add('offerings', { id: 'offerings', kind: 'figures', name: 'What’s on offer', figures, spots, lines: spots.slice(0, 3).flatMap((spot, i) => line(spot.line ?? figures[i].label, spot.key)) });
  }

  if (profile.timeline.length > 0) {
    const dated = [...profile.timeline].sort((a, b) => a.date.localeCompare(b.date));
    // Past the most a road can hold, what the owner highlighted stays, then the latest.
    const kept = new Set([...dated].reverse().sort((a, b) => Number(b.highlight) - Number(a.highlight)).slice(0, MAX.stops));
    const entries = dated.filter((entry) => kept.has(entry));
    // Years tell a long road apart; within one or two, the month does.
    const byMonth = new Set(entries.map((entry) => entry.date.slice(0, 4))).size < entries.length;
    const stops = entries.map((entry, i): Stop => ({
      key: entry.key ?? `stop-${i}`, when: byMonth ? monthOf(entry.date) : entry.date.slice(0, 4), label: entry.label, note: entry.organization,
    }));
    add('timeline', {
      id: 'timeline', kind: 'road', name: names.timeline, stops,
      spots: entries.map((entry, i) => ({ key: stops[i].key, line: firstSentence(entry.description) ?? sentence(entry.label, entry.organization) })),
      lines: entries.map((entry, i) => ({ spot: stops[i].key, text: sentence(entry.label, entry.organization) })),
    });
  }

  if (profile.capabilities.length > 0) {
    const words = profile.capabilities.slice(0, MAX.words).map((item, i) => word(item.key ?? `skill-${i}`, item.name));
    const spots = profile.capabilities.slice(0, MAX.words).map((item, i) => ({ key: words[i].key, line: firstSentence(item.description) }));
    add('capabilities', { id: 'capabilities', kind: 'words', name: names.capabilities, words, spots, lines: spots.filter((spot) => spot.line).slice(0, 3).flatMap((spot) => line(spot.line, spot.key)) });
  }

  if (profile.testimonials.length > 0) {
    const told = [...profile.testimonials].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, MAX.quotes);
    const quotes = told.map((quote, i): Quote => ({ key: quote.key ?? `quote-${i}`, text: quote.text.trim(), author: quote.author, role: [quote.role, quote.organization].filter(Boolean).join(', ') || null }));
    add('testimonials', { id: 'testimonials', kind: 'voices', name: 'In their words', quotes, spots: quotes.map((quote) => ({ key: quote.key, line: null })), lines: [] });
  }

  const images = profile.media.filter((item) => item.type === 'image' && item.url).slice(0, MAX.pictures);
  if (images.length > 0) {
    const pictures = images.map((item, i): Picture => ({ key: item.key ?? `image-${i}`, url: item.url, alt: item.caption?.trim() || `Picture ${i + 1}`, marks: [] }));
    add('media', {
      id: 'media', kind: 'object', name: 'Pictures', pictures, points: [], href: null,
      spots: pictures.map((picture, i) => ({ key: picture.key, line: firstSentence(images[i].caption) })),
      lines: pictures.slice(0, 4).flatMap((picture, i) => line(firstSentence(images[i].caption), picture.key)),
    });
  }

  if (profile.content.length > 0) {
    const items = [...profile.content].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, MAX.points + 2);
    const words = items.map((item, i) => ({ ...word(item.key ?? `content-${i}`, item.title), href: item.url, note: item.date ? item.date.slice(0, 4) : null }));
    add('content', { id: 'content', kind: 'words', name: 'Written and said', words, spots: words.map((item, i) => ({ key: item.key, line: firstSentence(items[i].description) })), lines: [] });
  }

  if (profile.team.length > 0) {
    const people = profile.team.slice(0, MAX.words);
    const words = people.map((person, i) => ({ ...word(person.key ?? `person-${i}`, person.name), note: person.role, image: person.avatarUrl }));
    add('team', { id: 'team', kind: 'words', name: names.team, words, spots: words.map((item, i) => ({ key: item.key, line: firstSentence(people[i].bio) })), lines: [] });
  }

  const works = profile.works.map(workPlace);
  const stories = profile.works.map(storyPlace).filter((place): place is Place => place !== null);
  const featuredFirst = works.map((place, i) => ({ place, featured: profile.works[i].featured })).sort((a, b) => Number(b.featured) - Number(a.featured)).map(({ place }) => place);
  const shared = featuredFirst.slice(OWN_LIGHT_WORKS);
  if (shared.length > 1) {
    const words = shared.slice(0, MAX.words).map((place) => ({ ...word(place.id, place.name), opens: place.id }));
    add(MORE_WORKS, { id: MORE_WORKS, kind: 'words', name: 'More work', words, spots: words.map((item) => ({ key: item.key, line: null })), lines: [] });
  }
  const workLights = [...featuredFirst.slice(0, shared.length === 1 ? OWN_LIGHT_WORKS + 1 : OWN_LIGHT_WORKS), ...(sections.has(MORE_WORKS) ? [sections.get(MORE_WORKS)!] : [])];

  const rings: Ring[] = [
    ...(social.calendarUrl ? [{ key: BOOKING_RING, label: 'Book a time', note: null, href: social.calendarUrl }] : []),
    ...social.links.map((link, i) => ({ key: `link-${i}`, label: link.label || platformLabel(link.platform), note: null, href: link.url })),
  ].slice(0, MAX.rings);
  const meet: Place | null = rings.length > 0
    ? { id: 'contact', kind: 'meet', name: entityType === 'individual' ? `Meet ${owner}` : 'Get in touch', rings, spots: [], lines: [{ text: rings.length > 1 ? 'Choose where you’d like to go.' : 'This way, when you’re ready.', spot: null }] }
    : null;

  const nameplate: Place = {
    id: 'identity', kind: 'name', name: identity.name, tagline: clean(identity.tagline),
    facts: [identity.location, identity.industry, identity.availability].filter((fact): fact is string => Boolean(fact?.trim())),
    spots: [], lines: [],
  };

  const led = LEAD_ORDER[entityType].flatMap((section) => (section === 'works' ? workLights : sections.has(section) ? [sections.get(section)!] : []));
  const lights = [...led.slice(0, MAX_LIGHTS - (meet ? 1 : 0)), ...(meet ? [meet] : [])];
  const every = [nameplate, ...works, ...stories, ...sections.values(), ...(meet ? [meet] : [])];

  return { places: new Map(every.map((place) => [place.id, place])), lights, owner };
}

function word(key: string, text: string): Word {
  return { key, text, note: null, image: null, href: null, opens: null };
}

/** "2026-09" → "Sep ’26". A date with no month is its year. */
const monthOf = (date: string) => (/^\d{4}-\d{2}/.test(date) ? formatMonth(date.slice(0, 7)).replace(/\b\d\d(\d\d)\b/, '’$1') : date.slice(0, 4));

/** "Senior engineer at Northwind." */
function sentence(label: string, organization: string | null | undefined): string {
  const said = organization ? `${label} at ${organization}` : label;
  return /[.!?…]$/.test(said) ? said : `${said}.`;
}

/** The place, and the spot in it, for what the agent just put on screen. Null when this page has nothing for it. */
export function placeForSlide(portfolio: Portfolio, slide: IncomingSlide, focusKey: string | null): { place: Place; spot: string | null } | null {
  const [, workKey, , stageKey] = /^work:([^:]+)(:stage:(.+))?$/.exec(slide.slideId) ?? [];
  if (stageKey) {
    const story = portfolio.places.get(storyId(workKey));
    return story ? { place: story, spot: stageKey } : null;
  }
  const place = portfolio.places.get(slide.slideId);
  if (!place) return null;
  const known = focusKey !== null && place.spots.some((spot) => spot.key === focusKey);
  return { place, spot: known ? focusKey : null };
}
