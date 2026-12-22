import type { EntityType, ProfileSection } from '@typings/profileApi';

// ─── Entity-dependent copy ───────────────────────────────────────────────────
// A person has "experience"; a company has "milestones". Every screen that
// names a knowledge section reads the name from here, so the rail, the section
// heading, the setup checklist and the display previews always agree.

export interface EntityCopy {
  /** The word used in prose: "this individual", "this company". */
  noun: string;
  /** The indefinite article that goes with `noun`. */
  article: 'a' | 'an';
  identity: string;
  capabilities: string;
  /** Singular for one capability: "skill", "feature", "capability". */
  capability: string;
  /** Its plural, in prose: "skills", "features", "capabilities". */
  capabilityPlural: string;
  timeline: string;
  works: string;
  /** The verb phrase for adding one work item. */
  addWork: string;
}

const ENTITY_COPY: Record<EntityType, EntityCopy> = {
  individual: {
    noun: 'individual', article: 'an', identity: 'About you', capabilities: 'Expertise', capability: 'skill', capabilityPlural: 'skills',
    timeline: 'Experience', works: 'Work', addWork: 'Add a project or work sample',
  },
  company: {
    noun: 'company', article: 'a', identity: 'Company profile', capabilities: 'Capabilities', capability: 'capability', capabilityPlural: 'capabilities',
    timeline: 'Milestones', works: 'Products & case studies', addWork: 'Add a product or case study',
  },
  product: {
    noun: 'product', article: 'a', identity: 'Product profile', capabilities: 'Features', capability: 'feature', capabilityPlural: 'features',
    timeline: 'Releases', works: 'Stories & use cases', addWork: 'Add a product story',
  },
  organization: {
    noun: 'organization', article: 'an', identity: 'Organization', capabilities: 'Capabilities', capability: 'capability', capabilityPlural: 'capabilities',
    timeline: 'Milestones', works: 'Work & initiatives', addWork: 'Add a project or initiative',
  },
};

export function entityCopy(entityType: EntityType): EntityCopy {
  return ENTITY_COPY[entityType];
}

/** The sections whose names do not depend on the entity type. */
const FIXED_SECTION_LABELS: Record<Exclude<ProfileSection, 'identity' | 'capabilities' | 'timeline' | 'works'>, string> = {
  offerings: 'Offerings',
  metrics: 'Metrics',
  testimonials: 'Testimonials',
  team: 'Team',
  content: 'Writing and talks',
  media: 'Gallery images',
  social: 'Contact links',
};

/**
 * What a knowledge section is called for this entity type — in the draft
 * review, the deck's gap notice and anywhere else a section is named.
 */
export function sectionLabel(section: ProfileSection, entityType: EntityType): string {
  const copy = ENTITY_COPY[entityType];
  switch (section) {
    case 'identity':
      return copy.identity;
    case 'capabilities':
      return copy.capabilities;
    case 'timeline':
      return copy.timeline;
    case 'works':
      return copy.works;
    default:
      return FIXED_SECTION_LABELS[section];
  }
}
