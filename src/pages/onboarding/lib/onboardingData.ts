import type {
  CapabilityEntryDto,
  EntityType,
  ProfileDraftResponseDto,
  ProfileVisibility,
  SocialDto,
  TimelineEntryDto,
  WorkEntryDto,
} from '@typings/profileApi';
import { EntityType as Entity } from '@typings/profileApi';
import { emptySocial } from '@app/lib/profile/entryFactories';

/** The identity fields as the form holds them: strings, never null. */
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

/** Everything setup collects, on either path. */
export interface OnboardingData {
  username: string;
  visibility: ProfileVisibility;
  protectedPassword: string;
  identity: IdentityStepData;
  /** The owner's description — saved as `brief.text` and the input to generation. */
  description: string;
  /**
   * The draft under review. Kept with the rest so a refresh on Review does
   * not pay for a second generation; cleared when setup ends.
   */
  generated: ProfileDraftResponseDto | null;
  capabilities: CapabilityEntryDto[];
  timeline: TimelineEntryDto[];
  works: WorkEntryDto[];
  social: SocialDto;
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
  capabilities: [],
  timeline: [],
  works: [],
  social: emptySocial(),
};
