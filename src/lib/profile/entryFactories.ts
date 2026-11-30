import type {
  CapabilityEntryDto,
  ContentEntryDto,
  EntityType,
  MediaEntryDto,
  MetricEntryDto,
  OfferingEntryDto,
  ScreenshotDto,
  SocialDto,
  StageEntryDto,
  TeamMemberEntryDto,
  TestimonialEntryDto,
  TimelineEntryDto,
  WorkEntryDto,
} from '@typings/profileApi';
import { ContentType, TestimonialRelationship } from '@typings/profileApi';
import { defaultTimelineCategory, defaultWorkType } from './options';

// ─── Entry factories ─────────────────────────────────────────────────────────
// One place that knows what a blank entry looks like. Onboarding steps and the
// dashboard editors both add rows, and each used to carry its own copy of these
// defaults — which is how a blank `platform` on one side and 'github' on the
// other came to disagree. Anything whose default depends on the entity type
// takes it as an argument.

export type SocialLink = SocialDto['links'][number];

export const emptyCapability = (name = ''): CapabilityEntryDto => ({
  name,
  description: null,
  icon: null,
  category: null,
  proficiency: null,
  yearsOfExperience: null,
});

export const emptyTimelineEntry = (entityType: EntityType): TimelineEntryDto => ({
  category: defaultTimelineCategory(entityType),
  date: '',
  endDate: null,
  label: '',
  organization: null,
  organizationLogoUrl: null,
  description: null,
  highlight: false,
  url: null,
});

export const emptyWork = (entityType: EntityType): WorkEntryDto => ({
  type: defaultWorkType(entityType),
  name: '',
  tagline: null,
  description: '',
  url: null,
  repoUrl: null,
  coverImage: null,
  screenshots: [],
  technologies: [],
  tags: [],
  status: 'completed',
  highlights: [],
  featured: false,
  codeSnippets: [],
  date: '',
  stages: [],
});

export const emptyScreenshot = (): ScreenshotDto => ({ url: '', caption: null, hotspots: [] });

export const emptyStage = (): StageEntryDto => ({
  label: '',
  status: 'completed',
  summary: '',
  detail: null,
  date: null,
  endDate: null,
  highlights: [],
});

/** Defaults to a real platform: a blank one silently disqualified the row from being saved. */
export const emptySocialLink = (): SocialLink => ({ platform: 'github', url: '', label: null });

export const emptySocial = (): SocialDto => ({ links: [], email: null, phone: null, calendarUrl: null });

export const emptyOffering = (): OfferingEntryDto => ({
  name: '', description: '', icon: null, price: null, features: [], highlighted: false, tags: [], cta: null,
});

export const emptyMetric = (): MetricEntryDto => ({
  value: '', label: '', description: null, icon: null, category: null,
});

export const emptyTestimonial = (): TestimonialEntryDto => ({
  text: '', author: '', role: null, organization: null, avatarUrl: null,
  relationship: TestimonialRelationship.Other, featured: false,
});

export const emptyTeamMember = (): TeamMemberEntryDto => ({
  name: '', role: '', bio: null, avatarUrl: null, links: [],
});

export const emptyContent = (): ContentEntryDto => ({
  type: ContentType.Other, title: '', url: '', description: null, thumbnailUrl: null, date: null, tags: [], featured: false,
});

export const emptyMedia = (): MediaEntryDto => ({ url: '', caption: null, type: 'image', category: null });
