import type {
  CapabilityEntryDto,
  ContentEntryDto,
  MediaEntryDto,
  MetricEntryDto,
  OfferingEntryDto,
  TeamMemberEntryDto,
  TestimonialEntryDto,
  TimelineEntryDto,
  WorkEntryDto,
} from '@typings/profileApi';
import { STAGE_SUMMARY_MAX_LENGTH } from '@typings/profileApi';
import type { SocialLink } from './entryFactories';

// ─── What the API will refuse, said before it is sent ────────────────────────
// Setup and the dashboard both save lists of entries, and the API rejects a
// whole PATCH for one bad row. These functions are the single answer to "may
// this entry be saved, and if not, which field needs what". No screen filters
// rows silently: an entry with problems stays on screen and says so.

/** The API's limit for every list on a profile. */
export const MAX_ENTRIES = 100;

/** One message per field that needs attention. Empty when the entry may be saved. */
export type Problems<T> = Partial<Record<keyof T, string>>;

export const hasProblems = (problems: object): boolean => Object.keys(problems).length > 0;

const URL_MESSAGE = 'Enter a full link, like https://example.com';
const URL_SHAPE = /^https?:\/\/[^\s/?#]+\.[^\s/?#.]{2,}([/?#]\S*)?$/i;
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** `example.com/me` → `https://example.com/me`. Call on blur, never while typing. */
export function normaliseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

/** `null` when blank or valid; blank is a required-field question, not a URL one. */
export function urlProblem(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  return URL_SHAPE.test(value.trim()) ? null : URL_MESSAGE;
}

export function emailProblem(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  return EMAIL_SHAPE.test(value.trim()) ? null : 'Enter a full email address, like you@example.com';
}

/** Drops the fields with nothing to say, so `hasProblems` can count keys. */
function collect<T>(checks: { [K in keyof T]?: string | null }): Problems<T> {
  const problems: Problems<T> = {};
  for (const key of Object.keys(checks) as (keyof T)[]) {
    const message = checks[key];
    if (typeof message === 'string') problems[key] = message;
  }
  return problems;
}

const missing = (value: string | null | undefined, message: string) => (value?.trim() ? null : message);

export const capabilityProblems = (entry: CapabilityEntryDto): Problems<CapabilityEntryDto> => collect({
  name: missing(entry.name, 'Add a name'),
  yearsOfExperience: entry.yearsOfExperience !== null && entry.yearsOfExperience < 0 ? 'Use zero or more' : null,
});

export const timelineProblems = (entry: TimelineEntryDto): Problems<TimelineEntryDto> => collect({
  label: missing(entry.label, 'Add a title'),
  date: missing(entry.date, 'Add a start date'),
  // "YYYY-MM" compares correctly as text.
  endDate: entry.endDate && entry.date && entry.endDate < entry.date ? 'The end is before the start' : null,
  url: urlProblem(entry.url),
});

export const workProblems = (entry: WorkEntryDto): Problems<WorkEntryDto> => collect({
  name: missing(entry.name, 'Add a name'),
  date: missing(entry.date, 'Add a date'),
  url: urlProblem(entry.url),
  repoUrl: urlProblem(entry.repoUrl),
  stages: entry.stages.some((stage) => !stage.label.trim() || !stage.summary.trim())
    ? 'Every stage needs a name and a spoken line'
    : entry.stages.some((stage) => stage.summary.length > STAGE_SUMMARY_MAX_LENGTH)
      ? `Keep each spoken line under ${STAGE_SUMMARY_MAX_LENGTH} characters`
      : null,
  screenshots: entry.screenshots.some((shot) => !shot.url)
    ? 'Upload an image for every screenshot'
    : entry.screenshots.some((shot) => (shot.hotspots ?? []).some((spot) => !spot.label.trim() || !spot.note.trim()))
      ? 'Every hotspot needs a name and a line for your agent'
      : null,
});

export const offeringProblems = (entry: OfferingEntryDto): Problems<OfferingEntryDto> => collect({
  name: missing(entry.name, 'Add a name'),
  description: missing(entry.description, 'Add a description'),
  cta: entry.cta && (!entry.cta.label.trim() || !entry.cta.url.trim())
    ? 'The button needs both a label and a link'
    : urlProblem(entry.cta?.url),
});

export const metricProblems = (entry: MetricEntryDto): Problems<MetricEntryDto> => collect({
  value: missing(entry.value, 'Add the number'),
  label: missing(entry.label, 'Say what it measures'),
});

export const testimonialProblems = (entry: TestimonialEntryDto): Problems<TestimonialEntryDto> => collect({
  text: missing(entry.text, 'Add the quote'),
  author: missing(entry.author, 'Add who said it'),
});

export const teamProblems = (entry: TeamMemberEntryDto): Problems<TeamMemberEntryDto> => collect({
  name: missing(entry.name, 'Add a name'),
  role: missing(entry.role, 'Add a role'),
  links: entry.links.some((link) => !link.url.trim() || urlProblem(link.url)) ? 'Every link needs a full address' : null,
});

export const contentProblems = (entry: ContentEntryDto): Problems<ContentEntryDto> => collect({
  title: missing(entry.title, 'Add a title'),
  url: missing(entry.url, 'Add the link') ?? urlProblem(entry.url),
});

export const mediaProblems = (entry: MediaEntryDto): Problems<MediaEntryDto> => collect({
  url: entry.type === 'image'
    ? missing(entry.url, 'Upload an image')
    : missing(entry.url, 'Add the video link') ?? urlProblem(entry.url),
});

export const socialLinkProblems = (entry: SocialLink): Problems<SocialLink> => collect({
  url: missing(entry.url, 'Add the link') ?? urlProblem(entry.url),
});
