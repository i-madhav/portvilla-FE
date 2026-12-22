import { MAX_DESCRIPTION_LENGTH } from '@typings/profileApi';
import type { CreateProfilePayload, IdentityDto, ProfileVisibility, UpdateProfilePayload } from '@typings/profileApi';
import { orNull } from '@app/lib/ui/formHelpers';
import type { IdentityStepData, OnboardingData } from './onboardingData';
import type { OnboardingStep } from './steps';

// ─── Step data → API bodies ──────────────────────────────────────────────────

function identityPayload(i: IdentityStepData): IdentityDto {
  return {
    entityType: i.entityType,
    name: i.name.trim(),
    tagline: orNull(i.tagline),
    bio: orNull(i.bio),
    about: orNull(i.about),
    location: orNull(i.location),
    foundedOrBorn: orNull(i.foundedOrBorn),
    industry: orNull(i.industry),
    availability: orNull(i.availability),
  };
}

/**
 * An empty description says nothing, so the key is omitted rather than written
 * blank. So is one over the limit: on the manual path it is only left over from
 * Describe, and must not stop the essentials from saving.
 */
function briefPayload(d: OnboardingData): UpdateProfilePayload['brief'] {
  const text = orNull(d.description);
  return text && text.length <= MAX_DESCRIPTION_LENGTH ? { text } : undefined;
}

export function buildCreatePayload(d: OnboardingData): CreateProfilePayload {
  return {
    username: d.username,
    visibility: d.visibility,
    protectedPassword: d.visibility === 'protected' ? d.protectedPassword : undefined,
    identity: identityPayload(d.identity),
    brief: briefPayload(d),
  };
}

/** What a step owns on the server; `null` when it has nothing to send. */
export function patchBodyFor(step: OnboardingStep, d: OnboardingData, savedVisibility: ProfileVisibility): UpdateProfilePayload | null {
  switch (step) {
    case 'account':
      // The address is fixed once the profile exists; who may open it is not.
      if (d.visibility === savedVisibility && !d.protectedPassword) return null;
      return {
        visibility: {
          visibility: d.visibility,
          ...(d.visibility === 'protected' && d.protectedPassword ? { protectedPassword: d.protectedPassword } : {}),
        },
      };
    case 'describe':
      return { identity: { entityType: d.identity.entityType, name: d.identity.name.trim() }, brief: briefPayload(d) };
    case 'identity':
    case 'resume': // reading a résumé fills identity fields in
      return { identity: identityPayload(d.identity) };
    case 'skills':
      return { capabilities: d.capabilities };
    case 'journey':
      return { timeline: d.timeline };
    case 'work':
      return { works: d.works };
    case 'contact':
      return { social: { ...d.social, email: orNull(d.social.email ?? ''), phone: orNull(d.social.phone ?? '') } };
    default:
      return null;
  }
}
