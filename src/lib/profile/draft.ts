import type {
  GeneratedSection,
  ProfileDataResponseDto,
  ProfileDraft,
  ProfileDraftResponseDto,
  SectionStatus,
  UpdateProfilePayload,
} from '@typings/profileApi';
import { GENERATED_SECTIONS, MAX_DESCRIPTION_LENGTH, MIN_DESCRIPTION_LENGTH } from '@typings/profileApi';
import { isApiError } from '@app/lib/api';

// ─── A generated draft, read against the profile it would change ─────────────
// Pure functions shared by the two places an owner reviews a draft: onboarding's
// Review step and the dashboard's regenerate flow. Both accept through the same
// `PATCH /profiles/me`, so the rules for what accepting does live here once.

/**
 * The identity fields generation may fill. Name and entity type are the
 * owner's input and images are never generated (plan §2, §12).
 */
const IDENTITY_FIELDS = ['tagline', 'bio', 'about', 'location', 'foundedOrBorn', 'industry', 'availability'] as const;

/**
 * PATCH writes these whole, so accepting one replaces every saved entry.
 * `identity` and `social` are merged field by field instead.
 */
const REPLACED_SECTIONS: ReadonlySet<GeneratedSection> = new Set<GeneratedSection>([
  'capabilities', 'timeline', 'works', 'offerings', 'metrics', 'testimonials', 'team', 'content',
]);

/** One row of the review: what the draft holds for a section, and what it would change. */
export interface DraftSectionSummary {
  section: GeneratedSection;
  status: SectionStatus;
  /** Entries in the draft — for identity and social, the fields it filled. */
  drafted: number;
  /** The same count on the saved profile. */
  saved: number;
  /** True when accepting replaces the saved entries rather than merging into them. */
  replaces: boolean;
}

const filled = (value: string | null | undefined): boolean => typeof value === 'string' && value.trim().length > 0;

function socialCount(social: { links?: unknown[]; email?: string | null; phone?: string | null; calendarUrl?: string | null } | undefined): number {
  if (!social) return 0;
  return (social.links?.length ?? 0) + [social.email, social.phone, social.calendarUrl].filter(filled).length;
}

function draftedCount(draft: ProfileDraft, section: GeneratedSection): number {
  if (section === 'identity') return IDENTITY_FIELDS.filter((field) => filled(draft.identity?.[field])).length;
  if (section === 'social') return socialCount(draft.social);
  return draft[section]?.length ?? 0;
}

function savedCount(profile: ProfileDataResponseDto, section: GeneratedSection): number {
  if (section === 'identity') return IDENTITY_FIELDS.filter((field) => filled(profile.identity[field])).length;
  if (section === 'social') return socialCount(profile.social);
  return profile[section].length;
}

/** Every generated section, in the API's order, with its counts. */
export function summariseDraft(result: ProfileDraftResponseDto, profile: ProfileDataResponseDto): DraftSectionSummary[] {
  return GENERATED_SECTIONS.map((section) => ({
    section,
    status: result.sections[section],
    drafted: draftedCount(result.draft, section),
    saved: savedCount(profile, section),
    replaces: REPLACED_SECTIONS.has(section),
  }));
}

/**
 * What the review ticks before the owner touches anything: every section the
 * draft filled that the profile has nothing in yet. A section the owner
 * already wrote stays theirs unless they choose otherwise (plan, edge cases).
 */
export function defaultAcceptedSections(summaries: readonly DraftSectionSummary[]): GeneratedSection[] {
  return summaries.filter((row) => row.drafted > 0 && row.saved === 0).map((row) => row.section);
}

function copySection<K extends GeneratedSection>(from: ProfileDraft, to: UpdateProfilePayload, key: K): void {
  if (from[key] !== undefined) to[key] = from[key];
}

/**
 * The `PATCH /profiles/me` body that accepts `sections` of a draft and saves
 * the description they came from (plan §5: accept is the existing PATCH).
 * A section absent from the draft is never sent, even when asked for — an
 * absent section is "nothing found", and sending it would clear the profile's.
 */
export function acceptPayload(
  draft: ProfileDraft,
  sections: readonly GeneratedSection[],
  description: string,
): UpdateProfilePayload {
  const payload: UpdateProfilePayload = { brief: { text: description } };
  for (const section of sections) copySection(draft, payload, section);
  return payload;
}

/** What `payload` is about to overwrite, so that Undo can put it back. */
export function beforeSaving(profile: ProfileDataResponseDto, payload: UpdateProfilePayload): UpdateProfilePayload {
  const { identity, social, brief, ...lists } = payload;
  const previous: Record<string, unknown> = {};
  for (const section of Object.keys(lists) as (keyof typeof lists)[]) previous[section] = profile[section];
  // Identity merges field by field: a field that was empty has to be cleared, not left out.
  if (identity) {
    previous.identity = Object.fromEntries(
      (Object.keys(identity) as (keyof typeof identity)[]).map((field) => [field, profile.identity[field] ?? null]),
    );
  }
  if (social) previous.social = profile.social;
  if (brief) previous.brief = { text: profile.brief.text };
  return previous as UpdateProfilePayload;
}

/**
 * Whether a description is worth a generation: the API's bounds, measured on
 * the trimmed text the client sends, so padding never gets a button enabled.
 */
export function isDescriptionReady(description: string): boolean {
  const length = description.trim().length;
  return length >= MIN_DESCRIPTION_LENGTH && length <= MAX_DESCRIPTION_LENGTH;
}

const GENERATION_FALLBACK = 'Something went wrong while drafting. Try again in a moment.';

const GENERATION_TIMEOUT = 'Drafting took longer than it should. Try again in a moment.';

/** Statuses whose body the API writes for the owner to read, so they pass through. */
const OWNER_READABLE_STATUSES = new Set([400, 502, 504]);

/**
 * A failed generation in the owner's words. The API writes its 400, 502 and
 * 504 messages for people ("Could not read your description well enough…",
 * "Reading your description took longer than it should…"), so those pass
 * through; the transport's own failures are translated. A 504 with no body
 * of ours — a gateway in front of the API giving up first — reads like the
 * client's own timeout, because to the owner it is the same thing.
 */
export function generationErrorMessage(error: unknown): string {
  if (!isApiError(error)) return GENERATION_FALLBACK;
  if (error.kind === 'timeout') return GENERATION_TIMEOUT;
  if (isDailyDraftLimit(error.body)) return error.message;
  if (error.status === 429) return 'You have drafted several times in the last few minutes. Wait a few minutes, then try again.';
  if (error.status === 504 && !hasApiMessage(error.body)) return GENERATION_TIMEOUT;
  if (OWNER_READABLE_STATUSES.has(error.status) || error.kind === 'network') return error.message;
  return GENERATION_FALLBACK;
}

/** The day's drafts are used up: waiting a few minutes, as the other 429 says, would not help. */
function isDailyDraftLimit(body: unknown): boolean {
  return typeof body === 'object' && body !== null && (body as { code?: unknown }).code === 'DAILY_DRAFT_LIMIT';
}

function hasApiMessage(body: unknown): boolean {
  return typeof body === 'object' && body !== null && typeof (body as { message?: unknown }).message === 'string';
}
