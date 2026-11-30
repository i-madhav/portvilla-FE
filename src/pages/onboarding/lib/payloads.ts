import type { CreateProfilePayload, IdentityDto, UpdateProfilePayload } from '@typings/profileApi';
import type { IdentityStepData, OnboardingData } from './onboardingData';
import type { OnboardingStep } from './steps';

// ─── Step data → API bodies ──────────────────────────────────────────────────

const orNull = (s: string): string | null => (s.trim() ? s.trim() : null);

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

/** The description as `brief`, or nothing when the owner has not written one. */
function briefPayload(d: OnboardingData): UpdateProfilePayload['brief'] {
  const text = orNull(d.description);
  return text ? { text } : undefined;
}

/**
 * The one-shot create, from whichever step creates the profile on this path —
 * Describe or Identity. The description rides along as `brief`, so a profile
 * never exists without the text it will be drafted from.
 */
export function buildCreatePayload(d: OnboardingData): CreateProfilePayload {
  return {
    username: d.username,
    visibility: d.visibility,
    protectedPassword: d.visibility === 'protected' ? d.protectedPassword : undefined,
    identity: identityPayload(d.identity),
    brief: briefPayload(d),
  };
}

/**
 * What a step saves once the profile exists. `describe` and `identity` also
 * run after creation — the owner went Back, or switched paths — and must save
 * their edits rather than drop them. `null` for steps that write nothing here:
 * `account` is folded into create, `resume` uploads through its own endpoint,
 * `generate` writes nothing and `review` accepts through its own PATCH.
 */
export function patchBodyFor(step: OnboardingStep, d: OnboardingData): UpdateProfilePayload | null {
  switch (step) {
    case 'describe':
      return { identity: { entityType: d.identity.entityType, name: d.identity.name.trim() }, brief: briefPayload(d) };
    case 'identity':
      return { identity: identityPayload(d.identity) };
    case 'skills':
      return { capabilities: d.capabilities };
    case 'journey':
      return { timeline: d.timeline };
    case 'work':
      return { works: d.works };
    case 'contact':
      return { social: d.social };
    default:
      return null;
  }
}
