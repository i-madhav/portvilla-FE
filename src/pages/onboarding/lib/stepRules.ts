import { isDescriptionReady } from '@app/lib/profile/draft';
import { MAX_ENTRIES, emailProblem, hasProblems, socialLinkProblems, timelineProblems, urlProblem, workProblems } from '@app/lib/profile/validation';
import { MAX_DESCRIPTION_LENGTH, validateUsername, type ProfileVisibility } from '@typings/profileApi';
import type { OnboardingData } from './onboardingData';
import type { OnboardingStep } from './steps';

// ─── What each step needs, and whether it holds anything ─────────────────────
// Continue is never disabled. Pressing it on an unfinished step says what is
// missing and marks the fields; a grey button said nothing.

export const MIN_ACCESS_PASSWORD = 6;

/** Left empty, the password of an already protected profile stays as it is. */
const keepsPassword = (d: OnboardingData, savedVisibility: ProfileVisibility | null): boolean =>
  savedVisibility === 'protected' && !d.protectedPassword;

/**
 * Why the step cannot be saved yet, in one sentence; `null` when it can.
 * `savedVisibility` is `null` until the profile exists.
 */
export function stepProblem(step: OnboardingStep, d: OnboardingData, savedVisibility: ProfileVisibility | null): string | null {
  switch (step) {
    case 'account':
      // Whether it is taken is the server's answer, so the step itself checks that.
      if (savedVisibility === null && !validateUsername(d.username).valid) return 'Choose an address for your agent.';
      if (d.visibility === 'protected' && !keepsPassword(d, savedVisibility) && d.protectedPassword.length < MIN_ACCESS_PASSWORD) {
        return `Set an access password of at least ${MIN_ACCESS_PASSWORD} characters.`;
      }
      return null;
    case 'describe':
      if (!d.identity.name.trim()) return 'Add a name.';
      if (d.description.trim().length > MAX_DESCRIPTION_LENGTH) return 'Shorten the description to continue.';
      return isDescriptionReady(d.description) ? null : 'Write a little more: about three sentences at least.';
    case 'identity':
      return d.identity.name.trim() ? null : 'Add a name.';
    case 'skills':
      return d.capabilities.length > MAX_ENTRIES ? `Keep ${MAX_ENTRIES} at most. Remove ${d.capabilities.length - MAX_ENTRIES} to continue.` : null;
    case 'journey':
      return d.timeline.some((entry) => hasProblems(timelineProblems(entry))) ? 'Some entries need a detail. Fill them in, or remove them.' : null;
    case 'work':
      return d.works.some((entry) => hasProblems(workProblems(entry))) ? 'Some entries need a detail. Fill them in, or remove them.' : null;
    case 'contact':
      if (emailProblem(d.social.email)) return 'Check the email address.';
      if (urlProblem(d.social.calendarUrl)) return 'Check the booking link.';
      return d.social.links.some((link) => hasProblems(socialLinkProblems(link))) ? 'Some links are not complete. Fill them in, or remove them.' : null;
    default:
      return null;
  }
}

/** True when an optional step holds nothing, so its button can honestly say Skip. */
export function isStepEmpty(step: OnboardingStep, d: OnboardingData): boolean {
  switch (step) {
    case 'resume':
      return d.fromResume === null;
    case 'skills':
      return d.capabilities.length === 0;
    case 'journey':
      return d.timeline.length === 0;
    case 'work':
      return d.works.length === 0;
    default:
      return false;
  }
}
