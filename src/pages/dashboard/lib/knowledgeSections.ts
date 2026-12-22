import type { EntityType, ProfileDataResponseDto, ProfileSection } from '@typings/profileApi';
import type { SlideTemplate } from '@typings/slides';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import type { Completeness } from '../hooks/useProfileCompleteness';

// ─── The Knowledge workspace, as data ────────────────────────────────────────
// Every profile section is one page, plus `preview`, the deck they produce. The
// ids are the API's section names, so a slide, a checklist item and a URL all
// name a page the same way and no mapping between them can go stale.

export type KnowledgeSectionId = ProfileSection | 'preview';

const SECTION_ORDER: readonly ProfileSection[] = [
  'identity', 'capabilities', 'timeline', 'works', 'social',
  'offerings', 'metrics', 'testimonials', 'team', 'content', 'media',
];

export const DEFAULT_KNOWLEDGE_SECTION: KnowledgeSectionId = 'identity';

/** Addresses from before each section had its own page. */
export const MOVED_SECTIONS: Readonly<Record<string, KnowledgeSectionId>> = { more: 'offerings', displays: 'preview' };

/**
 * The sections this profile has. A person has no team page, unless one was
 * saved while the profile was a company: saved knowledge is never hidden,
 * because the agent still answers from it.
 */
export function sectionsFor(profile: ProfileDataResponseDto): ProfileSection[] {
  return SECTION_ORDER.filter((section) => section !== 'team' || hasTeam(profile.identity.entityType) || profile.team.length > 0);
}

const hasTeam = (entityType: EntityType): boolean => entityType === 'company' || entityType === 'organization';

export interface KnowledgeSection {
  id: KnowledgeSectionId;
  label: string;
  /** Saved entries; undefined for pages that are not lists. */
  count?: number;
  needsAttention: boolean;
}

export function knowledgeSections(profile: ProfileDataResponseDto, completeness: Completeness): KnowledgeSection[] {
  const incomplete = new Set(completeness.items.filter((item) => !item.done).map((item) => item.target));
  const pages = sectionsFor(profile).map((section): KnowledgeSection => ({
    id: section,
    label: sectionLabel(section, profile.identity.entityType),
    count: section === 'identity' ? undefined : section === 'social' ? profile.social.links.length : profile[section].length,
    needsAttention: incomplete.has(section),
  }));
  return [...pages, { id: 'preview', label: 'Slide preview', needsAttention: false }];
}

const SECTION_BY_TEMPLATE: Record<SlideTemplate, ProfileSection> = {
  identity: 'identity',
  work: 'works',
  work_stage: 'works',
  capabilities: 'capabilities',
  timeline: 'timeline',
  contact: 'social',
  offerings: 'offerings',
  metrics: 'metrics',
  testimonials: 'testimonials',
  team: 'team',
  content: 'content',
  media: 'media',
};

/** The page that edits a slide; `null` for a template this build does not know. */
export function sectionForTemplate(template: string): ProfileSection | null {
  return Object.hasOwn(SECTION_BY_TEMPLATE, template) ? SECTION_BY_TEMPLATE[template as SlideTemplate] : null;
}

function isEmptyForTheDeck(profile: ProfileDataResponseDto, section: ProfileSection): boolean {
  switch (section) {
    case 'identity':
      return false; // the name alone projects the identity slide
    case 'media':
      return !profile.media.some((entry) => entry.type === 'image'); // videos are not projected
    case 'social':
      return profile.social.links.length === 0 && !profile.social.calendarUrl;
    default:
      return profile[section].length === 0;
  }
}

/** Sections this profile has that would add a slide if filled in. */
export function deckGaps(profile: ProfileDataResponseDto): ProfileSection[] {
  return sectionsFor(profile).filter((section) => isEmptyForTheDeck(profile, section));
}
