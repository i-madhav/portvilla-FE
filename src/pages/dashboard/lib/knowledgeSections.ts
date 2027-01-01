import type { EntityType, ProfileDataResponseDto, ProfileSection } from '@typings/profileApi';
import type { SlideTemplate } from '@typings/slides';
import { sectionLabel } from '@app/lib/profile/entityCopy';

// ─── The Knowledge workspace, as data ────────────────────────────────────────
// Every profile section is one page, plus two that work across all of them:
// `import`, which fills them from a codebase, and `preview`, the deck they
// produce. The ids are the API's section names, so a slide, a checklist item and
// a URL all name a page the same way and no mapping between them can go stale.

export type KnowledgeSectionId = ProfileSection | 'import' | 'preview';

/** The order a visitor's questions come in: who, what, prove it, what next. */
export const KNOWLEDGE_GROUPS: readonly { title: string; sections: readonly ProfileSection[] }[] = [
  { title: 'The introduction', sections: ['identity', 'timeline', 'team'] },
  { title: 'What you do', sections: ['capabilities', 'works', 'offerings'] },
  { title: 'The proof', sections: ['metrics', 'testimonials', 'content', 'media'] },
  { title: 'The next step', sections: ['social'] },
];

/** Addresses from before each section had its own page. */
export const MOVED_SECTIONS: Readonly<Record<string, KnowledgeSectionId>> = { more: 'offerings', displays: 'preview' };

const hasTeam = (entityType: EntityType): boolean => entityType === 'company' || entityType === 'organization';

/**
 * The groups with the sections this profile has. A person has no team page,
 * unless one was saved while the profile was a company: saved knowledge is never
 * hidden, because the agent still answers from it.
 */
export const groupsFor = (profile: ProfileDataResponseDto) =>
  KNOWLEDGE_GROUPS.map(({ title, sections }) => ({
    title,
    sections: sections.filter((section) => section !== 'team' || hasTeam(profile.identity.entityType) || profile.team.length > 0),
  }));

export const sectionsFor = (profile: ProfileDataResponseDto): ProfileSection[] =>
  groupsFor(profile).flatMap((group) => group.sections);

/** Saved entries; undefined for the one section that is not a list. */
export function entryCount(profile: ProfileDataResponseDto, section: ProfileSection): number | undefined {
  if (section === 'identity') return undefined;
  return section === 'social' ? profile.social.links.length : profile[section].length;
}

const PAGE_LABELS = { import: 'Fill from your code', preview: 'Slide preview' } as const;

export function knowledgeLabel(id: KnowledgeSectionId, entityType: EntityType): string {
  return id === 'import' || id === 'preview' ? PAGE_LABELS[id] : sectionLabel(id, entityType);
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

/** Nothing saved here that a slide or an answer could be made from. */
export function isSectionEmpty(profile: ProfileDataResponseDto, section: ProfileSection): boolean {
  switch (section) {
    case 'identity': {
      const { tagline, bio, about } = profile.identity;
      return ![tagline, bio, about].some((text) => text?.trim());
    }
    case 'media':
      return !profile.media.some((entry) => entry.type === 'image'); // videos are not projected
    case 'social':
      return profile.social.links.length === 0 && !profile.social.calendarUrl;
    default:
      return profile[section].length === 0;
  }
}

/** Sections this profile has that would add a slide if filled in. The name alone makes the identity slide. */
export function deckGaps(profile: ProfileDataResponseDto): ProfileSection[] {
  return sectionsFor(profile).filter((section) => section !== 'identity' && isSectionEmpty(profile, section));
}
