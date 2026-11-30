import type { EntityType, ProfileDataResponseDto, ProfileSection } from '@typings/profileApi';
import type { SlideTemplate } from '@typings/slides';
import { entityCopy } from '@app/lib/profile/entityCopy';
import type { Completeness } from '../hooks/useProfileCompleteness';
import type { ExtraSectionId } from '../sections/ExtraSections';

export const KNOWLEDGE_SECTION_IDS = [
  'identity',
  'capabilities',
  'timeline',
  'works',
  'more',
  'social',
  'displays',
] as const;

export type KnowledgeSectionId = (typeof KNOWLEDGE_SECTION_IDS)[number];

export const DEFAULT_KNOWLEDGE_SECTION: KnowledgeSectionId = 'identity';

export function isKnowledgeSectionId(value: string | undefined): value is KnowledgeSectionId {
  return !!value && (KNOWLEDGE_SECTION_IDS as readonly string[]).includes(value);
}

/** Which of the optional schema sections make sense for this entity type. */
export function visibleExtraSections(entityType: EntityType): ExtraSectionId[] {
  return entityType === 'company' || entityType === 'organization'
    ? ['offerings', 'metrics', 'testimonials', 'team', 'content', 'media']
    : ['offerings', 'metrics', 'testimonials', 'content', 'media'];
}

export interface KnowledgeSection {
  id: KnowledgeSectionId;
  label: string;
  /** True when a completeness item pointing at this section is unfinished. */
  needsAttention: boolean;
}

/**
 * The knowledge sections, in order. Labels follow the entity type, and the
 * attention marker is derived from the same completeness items the Overview
 * scores, so the two can never disagree.
 */
export function knowledgeSections(
  profile: ProfileDataResponseDto,
  completeness: Completeness,
): KnowledgeSection[] {
  const copy = entityCopy(profile.identity.entityType);
  const incomplete = new Set(
    completeness.items.filter((item) => !item.done).map((item) => item.target),
  );

  const base: Array<Omit<KnowledgeSection, 'needsAttention'>> = [
    { id: 'identity', label: copy.identity },
    { id: 'capabilities', label: copy.capabilities },
    { id: 'timeline', label: copy.timeline },
    { id: 'works', label: copy.works },
    { id: 'more', label: 'Proof & media' },
    { id: 'social', label: 'Contact' },
    { id: 'displays', label: 'Visitor displays' },
  ];

  return base.map((section) => ({ ...section, needsAttention: incomplete.has(section.id) }));
}

/** The tab each knowledge section is edited in; the proof sections share one. */
const TAB_BY_SECTION: Record<ProfileSection, KnowledgeSectionId> = {
  identity: 'identity',
  capabilities: 'capabilities',
  timeline: 'timeline',
  works: 'works',
  offerings: 'more',
  metrics: 'more',
  testimonials: 'more',
  team: 'more',
  content: 'more',
  media: 'more',
  social: 'social',
};

export function knowledgeTabFor(section: ProfileSection): KnowledgeSectionId {
  return TAB_BY_SECTION[section];
}

/** The section each slide template is projected from (the BE projector's cases). */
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

/**
 * Where *Edit this section* on the deck goes for a slide. `null` for a
 * template this build does not know yet — there is no tab to offer.
 */
export function knowledgeTabForTemplate(template: string): KnowledgeSectionId | null {
  return Object.hasOwn(SECTION_BY_TEMPLATE, template) ? TAB_BY_SECTION[SECTION_BY_TEMPLATE[template as SlideTemplate]] : null;
}

/** Every section a slide is projected from, in the order the gap notice names them. */
const PROJECTED_SECTIONS: readonly ProfileSection[] = [
  'capabilities', 'timeline', 'works', 'offerings', 'metrics', 'testimonials', 'team', 'content', 'media', 'social',
];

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

/**
 * The sections that project no slide because this owner has left them empty
 * — every one a gap in the deck. Not sections the product cannot show: since
 * 2026-09-26 every section has a template.
 */
export function deckGaps(profile: ProfileDataResponseDto): ProfileSection[] {
  return PROJECTED_SECTIONS.filter((section) => isEmptyForTheDeck(profile, section));
}
