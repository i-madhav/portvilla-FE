import type {
  AgentSpeakingSpeed,
  AgentTechnicalDepth,
  AgentTone,
  AgentVerbosity,
  CapabilityProficiency,
  ContentType,
  EntityType,
  ListenMode,
  ProfileVisibility,
  ReplyLanguage,
  StageEntryDto,
  TestimonialRelationship,
  TimelineCategory,
  TurnPatience,
  WorkType,
} from '@typings/profileApi';
import type { SlideTemplate } from '@typings/slides';
import {
  CapabilityProficiency as Proficiency,
  ContentType as Content,
  EntityType as Entity,
  TestimonialRelationship as Relationship,
  TimelineCategory as Category,
  WorkType as Work,
} from '@typings/profileApi';

// ─── Option lists ────────────────────────────────────────────────────────────
// The human label for every enum the profile API exposes, defined once. A
// select in onboarding and the same select in the dashboard read from here, so
// the two cannot drift, and the per-entity filters that decide which options
// make sense live beside the lists they filter.

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

/** Turn a `Record<value, label>` into the option list a select renders. */
export function toOptions<T extends string>(labels: Record<T, string>): Option<T>[] {
  return (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
}

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  individual: 'Individual / Freelancer',
  company: 'Company / Startup',
  product: 'Product',
  organization: 'Organization / Community',
};

export const VISIBILITY_OPTIONS: readonly Option<ProfileVisibility>[] = [
  { value: 'public', label: 'Public' },
  { value: 'protected', label: 'Password' },
  { value: 'private', label: 'Private' },
];

/** What a visitor gets. The API gives a password-protected profile no voice agent, so it says so. */
export const VISIBILITY_COPY: Record<ProfileVisibility, string> = {
  public: 'Anyone with the link sees your page and can talk to your agent.',
  protected: 'Visitors type your password to see your page. Voice calls don’t work while it is protected.',
  private: 'Visitors get “not found”, and so do you. Nobody can call your agent.',
};

export const TIMELINE_CATEGORY_LABELS: Record<TimelineCategory, string> = {
  career: 'Career / Job',
  education: 'Education',
  certification: 'Certification',
  award: 'Award',
  milestone: 'Milestone',
  product_launch: 'Product launch',
  other: 'Other',
};

/** Which timeline categories make sense for this entity type, in display order. */
export function timelineCategoriesFor(entityType: EntityType): Option<TimelineCategory>[] {
  const all = toOptions(TIMELINE_CATEGORY_LABELS);
  if (entityType === Entity.Individual) return all;
  if (entityType === Entity.Product) {
    const allowed = new Set<TimelineCategory>([Category.ProductLaunch, Category.Milestone, Category.Award, Category.Other]);
    return all.filter((option) => allowed.has(option.value));
  }
  return all.filter((option) => option.value !== Category.Career && option.value !== Category.Education);
}

export function defaultTimelineCategory(entityType: EntityType): TimelineCategory {
  if (entityType === Entity.Individual) return Category.Career;
  if (entityType === Entity.Product) return Category.ProductLaunch;
  return Category.Milestone;
}

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  project: 'Project',
  product: 'Product',
  case_study: 'Case study',
  artwork: 'Artwork',
  research: 'Research',
  other: 'Other',
};

export function workTypesFor(entityType: EntityType): Option<WorkType>[] {
  const all = toOptions(WORK_TYPE_LABELS);
  if (entityType === Entity.Individual) return all;
  if (entityType === Entity.Product) {
    const allowed = new Set<WorkType>([Work.Product, Work.CaseStudy, Work.Research, Work.Other]);
    return all.filter((option) => allowed.has(option.value));
  }
  if (entityType === Entity.Company) return all.filter((option) => option.value !== Work.Artwork);
  return all.filter((option) => option.value !== Work.Product);
}

export function defaultWorkType(entityType: EntityType): WorkType {
  return entityType === Entity.Company || entityType === Entity.Product ? Work.Product : Work.Project;
}

/** Shared by works and their stages — both carry the same lifecycle. */
export const WORK_STATUS_LABELS: Record<StageEntryDto['status'], string> = {
  completed: 'Done',
  'in-progress': 'In progress',
  active: 'Active',
  archived: 'Archived',
};

/** Still going — the statuses whose open date range reads "– now". */
export function isOngoing(status: StageEntryDto['status']): boolean {
  return status === 'active' || status === 'in-progress';
}

export const PROFICIENCY_LABELS: Record<CapabilityProficiency, string> = {
  [Proficiency.Familiar]: 'Familiar',
  [Proficiency.Proficient]: 'Proficient',
  [Proficiency.Expert]: 'Expert',
};

export const RELATIONSHIP_LABELS: Record<TestimonialRelationship, string> = {
  [Relationship.Colleague]: 'Colleague',
  [Relationship.Manager]: 'Manager',
  [Relationship.Client]: 'Client',
  [Relationship.User]: 'User',
  [Relationship.Investor]: 'Investor',
  [Relationship.Other]: 'Other',
};

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  [Content.Blog]: 'Blog post',
  [Content.Talk]: 'Talk',
  [Content.Paper]: 'Paper',
  [Content.Video]: 'Video',
  [Content.Podcast]: 'Podcast',
  [Content.Course]: 'Course',
  [Content.Other]: 'Other',
};

export const MEDIA_TYPE_LABELS = { image: 'Image', video: 'Video' } as const;

export const TONE_LABELS: Record<AgentTone, string> = { formal: 'Formal', balanced: 'Balanced', casual: 'Casual' };
export const VERBOSITY_LABELS: Record<AgentVerbosity, string> = { concise: 'Concise', detailed: 'Detailed' };
export const DEPTH_LABELS: Record<AgentTechnicalDepth, string> = { high: 'High', medium: 'Medium', low: 'Low' };
export const SPEED_LABELS: Record<AgentSpeakingSpeed, string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };

// ─── Agent stack ─────────────────────────────────────────────────────────────
// Labels for the closed vocabularies the FE owns. Model and voice labels come
// from the catalog response, never from here.

export const LISTEN_LABELS: Record<ListenMode, string> = {
  primary: 'Only that language',
  multilingual: 'Any language',
};

export const LISTEN_COPY: Record<ListenMode, string> = {
  primary: 'Sharper on your language, and cheaper. A visitor who speaks another language will not be understood.',
  multilingual: 'The agent recognises whichever language a visitor speaks, even mid-sentence.',
};

export const REPLY_LABELS: Record<ReplyLanguage, string> = {
  primary: 'Your language',
  match_visitor: 'The visitor’s language',
};

export const REPLY_COPY: Record<ReplyLanguage, string> = {
  primary: 'Every answer comes back in your primary language, whatever the visitor spoke.',
  match_visitor: 'The agent answers in the language it was asked in. Needs listening set to any language.',
};

export const PATIENCE_LABELS: Record<TurnPatience, string> = {
  quick: 'Quick',
  balanced: 'Balanced',
  patient: 'Patient',
};

export const PATIENCE_COPY: Record<TurnPatience, string> = {
  quick: 'Jumps in almost as soon as the visitor pauses. Snappy, but may talk over someone who thinks aloud.',
  balanced: 'Waits half a second. Right for most conversations.',
  patient: 'Waits nearly a second, for visitors who pause mid-thought or speak a second language.',
};

// ─── Deck ────────────────────────────────────────────────────────────────────

/** What each slide template is called on the owner's filmstrip. */
export const SLIDE_TEMPLATE_LABELS: Record<SlideTemplate, string> = {
  identity: 'Intro',
  work: 'Work',
  work_stage: 'Stage',
  capabilities: 'Capabilities',
  timeline: 'Timeline',
  contact: 'Contact',
  offerings: 'Offerings',
  metrics: 'Metrics',
  testimonials: 'Quotes',
  team: 'Team',
  content: 'Content',
  media: 'Gallery',
};

/**
 * What a description should cover, per entity type — the guidance beside the
 * Describe step's text box. Each line maps to a section generation can fill,
 * and says what makes it survive the grounding checks: a date for a story, a
 * number written out, a quote word for word, a link in full.
 */
export const DESCRIBE_GUIDANCE: Record<EntityType, readonly string[]> = {
  individual: [
    'What you do, and who you do it for',
    'Skills and tools, with how long you have used them',
    'Projects, each with a date and what came of it',
    'Roles, study and awards, with their years',
    'Numbers worth quoting, written out',
    'What people have said about your work, word for word, and who said it',
    'Talks, writing and links, in full',
  ],
  company: [
    'What the company does, and for whom',
    'Products and services, and what each one includes',
    'Case studies and launches, each with a date',
    'Plans and prices, if you publish them',
    'Numbers worth quoting: customers, growth, uptime',
    'What customers have said, word for word, and who said it',
    'The people behind it, and links in full',
  ],
  product: [
    'What the product does, and who it is for',
    'Its features, and what each one is for',
    'Stories and use cases, each with a date',
    'Releases and milestones, with their dates',
    'Plans and prices, if you publish them',
    'Numbers and quotes from users, word for word',
    'The team, and links in full',
  ],
  organization: [
    'The mission, and who it serves',
    'Programs and initiatives, each with a date',
    'Milestones, with their dates',
    'Impact, in numbers written out',
    'What members or partners have said, word for word',
    'The people who run it, and links in full',
  ],
};

/** Platforms a contact link can point at. 'other' is always last. */
export const SOCIAL_PLATFORMS = [
  'github', 'linkedin', 'x', 'website', 'dribbble', 'behance', 'youtube', 'instagram', 'other',
] as const;

/** Names their owners spell a particular way; the rest are capitalised as they are. */
const PLATFORM_NAMES: Partial<Record<string, string>> = { github: 'GitHub', linkedin: 'LinkedIn', youtube: 'YouTube' };

export const platformLabel = (platform: string): string => PLATFORM_NAMES[platform] ?? titleCase(platform);

/** "product_launch" → "Product launch"; used for enum values shown raw. */
export const titleCase = (value: string): string =>
  value.replace(/[_-]/g, ' ').replace(/^\w/, (char) => char.toUpperCase());

/**
 * The label for an enum value that arrived as a plain string — a slide
 * payload types its enums as `string`. A value this build does not know yet
 * (the backend grew the enum first) still reads, title-cased.
 */
export function labelFor<T extends string>(labels: Record<T, string>, value: string): string {
  return Object.hasOwn(labels, value) ? labels[value as T] : titleCase(value);
}
