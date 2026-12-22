import type {
  CapabilityEntryDto,
  EntityType,
  ProfileDataResponseDto,
  ProfileDraftResponseDto,
  ProfileVisibility,
  ResumeSuggestionsDto,
  SocialDto,
  TimelineEntryDto,
  WorkEntryDto,
} from '@typings/profileApi';
import { EntityType as Entity } from '@typings/profileApi';
import { emptySocial } from '@app/lib/profile/entryFactories';

export interface IdentityStepData {
  name: string;
  entityType: EntityType;
  tagline: string;
  bio: string;
  about: string;
  location: string;
  foundedOrBorn: string;
  industry: string;
  availability: string;
}

/**
 * Everything typed during setup. The steps render from it and write to it on
 * every keystroke, so moving between steps, refreshing and finishing early all
 * see the same thing the owner does.
 */
export interface OnboardingData {
  username: string;
  visibility: ProfileVisibility;
  /** Never written to storage (`draftStorage`): asked for again after a refresh. */
  protectedPassword: string;
  identity: IdentityStepData;
  description: string;
  generated: ProfileDraftResponseDto | null;
  /** The description `generated` was drafted from: an unchanged one is not paid for twice. */
  generatedFrom: string | null;
  capabilities: CapabilityEntryDto[];
  timeline: TimelineEntryDto[];
  works: WorkEntryDto[];
  social: SocialDto;
  /** What the résumé filled in, for the steps to say so. `null`: no résumé read. */
  fromResume: { capabilities: number; timeline: number; works: number } | null;
}

export const INITIAL_DATA: OnboardingData = {
  username: '',
  visibility: 'public',
  protectedPassword: '',
  identity: {
    name: '',
    entityType: Entity.Individual,
    tagline: '',
    bio: '',
    about: '',
    location: '',
    foundedOrBorn: '',
    industry: '',
    availability: '',
  },
  description: '',
  generated: null,
  generatedFrom: null,
  capabilities: [],
  timeline: [],
  works: [],
  social: emptySocial(),
  fromResume: null,
};

/** A résumé fills blanks. It never replaces something the owner already typed. */
export function mergeResume(data: OnboardingData, found: ResumeSuggestionsDto): Partial<OnboardingData> {
  const { identity } = data;
  const known = new Set(data.capabilities.map((entry) => entry.name.toLowerCase()));
  const capabilities = found.capabilities.filter((entry) => !known.has(entry.name.toLowerCase()));
  const timeline = data.timeline.length > 0 ? [] : found.timeline;
  // Extraction never derives a work's date; the Work step asks for it.
  const works = data.works.length > 0 ? [] : found.works.map((work) => ({ ...work, date: work.date ?? '' }));

  return {
    identity: {
      ...identity,
      tagline: identity.tagline || found.identity?.tagline || '',
      bio: identity.bio || found.identity?.bio || '',
      location: identity.location || found.identity?.location || '',
      industry: identity.industry || found.identity?.industry || '',
    },
    capabilities: [...data.capabilities, ...capabilities],
    timeline: [...data.timeline, ...timeline],
    works: [...data.works, ...works],
    fromResume: { capabilities: capabilities.length, timeline: timeline.length, works: works.length },
  };
}

/**
 * The ids the server gave new entries, copied onto the draft after a save.
 * Without them a second Continue would send the same entries as new ones.
 */
export function adoptSavedKeys(data: OnboardingData, saved: ProfileDataResponseDto): Partial<OnboardingData> {
  const adopt = <T extends { key?: string }>(mine: T[], theirs: { key?: string }[]): T[] =>
    mine.length === theirs.length ? mine.map((entry, index) => (entry.key ? entry : { ...entry, key: theirs[index].key })) : mine;
  return {
    capabilities: adopt(data.capabilities, saved.capabilities),
    timeline: adopt(data.timeline, saved.timeline),
    works: adopt(data.works, saved.works),
  };
}
