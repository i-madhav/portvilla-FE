import type {
  CapabilityEntryDto, ContentEntryDto, EntityType, MetricEntryDto, OfferingEntryDto, ProfileSection,
  TeamMemberEntryDto, TestimonialEntryDto, TimelineEntryDto, UpdateIdentityDto, WorkEntryDto,
} from '@typings/profileApi';
import { CapabilityProficiency, ContentType, TestimonialRelationship, TimelineCategory, WorkType } from '@typings/profileApi';
import {
  emptyCapability, emptyContent, emptyMetric, emptyOffering, emptySocialLink, emptyTeamMember, emptyTestimonial,
  emptyTimelineEntry, emptyWork, type SocialLink,
} from '../entryFactories';
import {
  capabilityProblems, contentProblems, hasProblems, metricProblems, normaliseUrl, offeringProblems, socialLinkProblems,
  teamProblems, testimonialProblems, timelineProblems, urlProblem, workProblems,
} from '../validation';

// ─── Reading a pasted portvilla.json ─────────────────────────────────────────
// The text was written by someone else's assistant about a codebase we never
// see. Only fields named here get through, each checked for its kind, and
// whatever is left out is reported with the reason: nothing goes missing quietly.

export const IMPORT_LIMITS = { tagline: 120, bio: 500, about: 2000, line: 200, text: 2000 } as const;
const MAX_INPUT = 500_000;

export const IDENTITY_FIELDS = ['tagline', 'bio', 'about', 'location', 'foundedOrBorn', 'industry', 'availability'] as const;
export type IdentityField = (typeof IDENTITY_FIELDS)[number];

/** Every section an import can fill; pictures come from the owner, not from code. */
export interface ImportedEntries {
  capabilities: CapabilityEntryDto;
  works: WorkEntryDto;
  timeline: TimelineEntryDto;
  offerings: OfferingEntryDto;
  metrics: MetricEntryDto;
  testimonials: TestimonialEntryDto;
  team: TeamMemberEntryDto;
  content: ContentEntryDto;
}
export type ImportedList = keyof ImportedEntries;

/** An entry and the file it came from. */
export interface Found<T> { entry: T; source: string | null }

export interface LeftOut { section: ProfileSection; name: string; reason: string }

export interface ImportedKnowledge {
  identity: Pick<UpdateIdentityDto, IdentityField>;
  lists: { [K in ImportedList]: Found<ImportedEntries[K]>[] };
  links: SocialLink[];
  bookingUrl: string | null;
  leftOut: LeftOut[];
}

export type ReadResult = { ok: true; knowledge: ImportedKnowledge } | { ok: false; error: string };

type Raw = Record<string, unknown>;
const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);

/** What must never reach a public page, however it was labelled. */
const SECRETS: readonly RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY/,
  /\b(?:sk|pk|rk|whsec)[-_](?=[\w-]*\d)[\w-]{16,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bAIza[\w-]{30,}/,
  /\bgh[opsur]_[A-Za-z0-9]{30,}/,
  /\bgithub_pat_\w{20,}/,
  /\bxox[abprs]-[\w-]{10,}/,
  /\beyJ[\w-]{10,}\.[\w-]{10,}\./,
  /[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i,
];
const holdsSecret = (value: unknown): boolean => {
  const text = JSON.stringify(value) ?? '';
  return SECRETS.some((pattern) => pattern.test(text));
};

const PRIVATE_HOST = /^(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[)|\.(?:local|internal|localhost|test|example|corp|lan)$/i;

/** A link a visitor could open, or null. */
function link(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const url = normaliseUrl(value);
  if (urlProblem(url)) return null;
  return PRIVATE_HOST.test(new URL(url).hostname) ? null : url;
}

/** Cut at the end of a sentence, or of a word, so nothing stops mid-word. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (stop > max / 2) return cut.slice(0, stop + 1);
  const space = cut.lastIndexOf(' ');
  return (space > 0 ? cut.slice(0, space) : cut).trimEnd();
}

function text(value: unknown, max: number = IMPORT_LIMITS.text): string | null {
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  // An assistant that has nothing to say sometimes says so.
  return clean === '' || /^(?:null|n\/?a|none|unknown|tbd)$/i.test(clean) ? null : clip(clean, max);
}
const line = (value: unknown) => text(value, IMPORT_LIMITS.line);
const lines = (value: unknown): string[] =>
  (Array.isArray(value) ? [...new Set(value.map(line).filter((item): item is string => item !== null))] : []);

/** "2026-03-14" and "2026/3" are months too. A bare year is not: guessing one would be inventing. */
function month(value: unknown): string {
  const match = typeof value === 'string' ? /^(\d{4})[-/](\d{1,2})(?:\D|$)/.exec(value.trim()) : null;
  const number = Number(match?.[2]);
  return match && number >= 1 && number <= 12 ? `${match[1]}-${String(number).padStart(2, '0')}` : '';
}

const oneOf = <T extends string>(allowed: Record<string, T>, value: unknown, fallback: T): T =>
  Object.values(allowed).find((item) => item === value) ?? fallback;

/** How each list's entry is read, and what the API would refuse it for. */
type Readers = { [K in ImportedList]: {
  read: (raw: Raw, entityType: EntityType) => ImportedEntries[K];
  problems: (entry: ImportedEntries[K]) => object;
  nameOf: (entry: ImportedEntries[K]) => string;
} };

export const READERS: Readers = {
  capabilities: {
    read: (raw) => ({
      ...emptyCapability(line(raw.name) ?? ''),
      description: text(raw.description),
      category: line(raw.category),
      proficiency: Object.values(CapabilityProficiency).find((level) => level === raw.proficiency) ?? null,
    }),
    problems: capabilityProblems,
    nameOf: (entry) => entry.name,
  },
  works: {
    read: (raw, entityType) => {
      const blank = emptyWork(entityType);
      return {
        ...blank,
        type: oneOf(WorkType, raw.type, blank.type),
        name: line(raw.name) ?? '',
        date: month(raw.date),
        tagline: line(raw.tagline),
        description: text(raw.description) ?? '',
        highlights: lines(raw.highlights),
        technologies: lines(raw.technologies),
        url: link(raw.url),
        repoUrl: link(raw.repoUrl),
      };
    },
    problems: workProblems,
    nameOf: (entry) => entry.name,
  },
  timeline: {
    read: (raw, entityType) => {
      const blank = emptyTimelineEntry(entityType);
      return {
        ...blank,
        category: oneOf(TimelineCategory, raw.category, blank.category),
        date: month(raw.date),
        endDate: month(raw.endDate) || null,
        label: line(raw.label) ?? '',
        organization: line(raw.organization),
        description: text(raw.description),
        url: link(raw.url),
      };
    },
    problems: timelineProblems,
    nameOf: (entry) => entry.label,
  },
  offerings: {
    read: (raw) => {
      const cta = isObject(raw.cta) ? { label: line(raw.cta.label), url: link(raw.cta.url) } : null;
      return {
        ...emptyOffering(),
        name: line(raw.name) ?? '',
        price: line(raw.price),
        description: text(raw.description) ?? '',
        features: lines(raw.features),
        cta: cta?.label && cta.url ? { label: cta.label, url: cta.url } : null,
      };
    },
    problems: offeringProblems,
    nameOf: (entry) => entry.name,
  },
  metrics: {
    read: (raw) => ({ ...emptyMetric(), value: line(raw.value) ?? '', label: line(raw.label) ?? '', description: text(raw.description) }),
    problems: metricProblems,
    nameOf: (entry) => [entry.value, entry.label].filter(Boolean).join(' '),
  },
  testimonials: {
    read: (raw) => ({
      ...emptyTestimonial(),
      text: text(raw.text) ?? '',
      author: line(raw.author) ?? '',
      role: line(raw.role),
      organization: line(raw.organization),
      relationship: oneOf(TestimonialRelationship, raw.relationship, TestimonialRelationship.Other),
    }),
    problems: testimonialProblems,
    nameOf: (entry) => entry.author,
  },
  team: {
    read: (raw) => ({ ...emptyTeamMember(), name: line(raw.name) ?? '', role: line(raw.role) ?? '', bio: text(raw.bio) }),
    problems: teamProblems,
    nameOf: (entry) => entry.name,
  },
  content: {
    read: (raw) => ({
      ...emptyContent(),
      type: oneOf(ContentType, raw.type, ContentType.Other),
      title: line(raw.title) ?? '',
      url: link(raw.url) ?? '',
      description: text(raw.description),
      date: month(raw.date) || null,
      tags: lines(raw.tags),
    }),
    problems: contentProblems,
    nameOf: (entry) => entry.title,
  },
};
export const IMPORTED_LISTS = Object.keys(READERS) as ImportedList[];

const SECRET_REASON = 'It looks like it holds a password or key. Take that out of your code too.';

function readList<K extends ImportedList>(section: K, value: unknown, entityType: EntityType, leftOut: LeftOut[]): Found<ImportedEntries[K]>[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    leftOut.push({ section, name: 'The whole section', reason: 'It is not a list.' });
    return [];
  }
  const { read, problems, nameOf } = READERS[section];
  const found: Found<ImportedEntries[K]>[] = [];
  const names = new Set<string>();
  value.forEach((raw: unknown, index) => {
    const entry = isObject(raw) ? read(raw, entityType) : null;
    const name = (entry && nameOf(entry)) || `Number ${index + 1}`;
    const leave = (reason: string) => leftOut.push({ section, name: holdsSecret(name) ? `Number ${index + 1}` : name, reason });
    if (!entry || !isObject(raw)) return leave('It is not an entry.');
    if (holdsSecret(entry)) return leave(SECRET_REASON);
    const wrong = problems(entry);
    if (hasProblems(wrong)) return leave(`${Object.values(wrong).join('. ')}.`);
    if (names.has(name.toLowerCase())) return leave('It is in the list twice.');
    names.add(name.toLowerCase());
    found.push({ entry, source: line(raw.source) });
  });
  return found;
}

function readIdentity(value: unknown, leftOut: LeftOut[]): ImportedKnowledge['identity'] {
  const identity: ImportedKnowledge['identity'] = {};
  if (!isObject(value)) return identity;
  for (const field of IDENTITY_FIELDS) {
    const max = field === 'tagline' || field === 'bio' || field === 'about' ? IMPORT_LIMITS[field] : IMPORT_LIMITS.line;
    const found = text(value[field], max);
    if (!found) continue;
    if (holdsSecret(found)) leftOut.push({ section: 'identity', name: field, reason: SECRET_REASON });
    else identity[field] = found;
  }
  return identity;
}

function readLinks(value: unknown, leftOut: LeftOut[]): SocialLink[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).flatMap((raw) => {
    const entry = { ...emptySocialLink(), platform: line(raw.platform)?.toLowerCase() ?? 'other', url: link(raw.url) ?? '', label: line(raw.label) };
    if (!hasProblems(socialLinkProblems(entry)) && !holdsSecret(entry)) return [entry];
    leftOut.push({ section: 'social', name: entry.platform, reason: 'A visitor could not open that link.' });
    return [];
  });
}

/** Assistants wrap JSON in a code fence or a sentence; the object is what is between the outer braces. */
function parse(input: string): ReadResult | Raw {
  const start = input.indexOf('{');
  const end = input.lastIndexOf('}');
  if (start < 0) return { ok: false, error: 'There is no JSON in that. Paste everything from the first { to the last }.' };
  try {
    const parsed: unknown = JSON.parse(input.slice(start, end + 1));
    if (isObject(parsed)) return parsed;
  } catch {
    // Said below: both ways of failing need the same thing from the owner.
  }
  return { ok: false, error: 'That JSON is cut off or has a mistake in it. Copy all of it again, or open the portvilla.json file instead.' };
}

/** What assistants call pictures. We never ask for them: they come from the owner, not from code. */
const PICTURES = /^(media|(cover|primary|profile)?(images?|pictures?|photos?)|screenshots?|gallery|logo|avatar)$/i;
const hasPictures = (raw: Raw): boolean =>
  Object.entries(raw).some(([key, value]) => PICTURES.test(key) && (Array.isArray(value) ? value.length > 0 : Boolean(value)));

export function readImport(input: string, entityType: EntityType): ReadResult {
  if (input.length > MAX_INPUT) return { ok: false, error: 'That is far bigger than a profile. Check that you picked portvilla.json.' };
  const raw = parse(input);
  if ('ok' in raw) return raw as ReadResult;

  const known = ['identity', 'links', 'bookingUrl', ...IMPORTED_LISTS];
  if (!known.some((name) => name in raw)) {
    return { ok: false, error: 'That JSON has none of the sections we asked for. Check that it came from the prompt above.' };
  }

  const leftOut: LeftOut[] = [];
  const identity = readIdentity(raw.identity, leftOut);
  const lists = Object.fromEntries(
    IMPORTED_LISTS.map((section) => [section, readList(section, raw[section], entityType, leftOut)]),
  ) as ImportedKnowledge['lists'];
  const entries = IMPORTED_LISTS.flatMap((section) => (Array.isArray(raw[section]) ? raw[section].filter(isObject) : []));
  if ([raw, raw.identity, ...entries].some((part) => isObject(part) && hasPictures(part))) {
    leftOut.push({ section: 'media', name: 'Pictures', reason: 'They can’t be added this way. Upload them yourself.' });
  }
  return { ok: true, knowledge: { identity, lists, links: readLinks(raw.links, leftOut), bookingUrl: link(raw.bookingUrl), leftOut } };
}
