import { INITIAL_DATA, type OnboardingData } from './onboardingData';
import { isOnboardingPath, isOnboardingStep, type OnboardingPath, type OnboardingStep } from './steps';

// ─── Draft persistence ───────────────────────────────────────────────────────
// Setup survives a refresh: the profile is created early so later steps PATCH
// real rows, and the answers, the path and the current step are kept here. A
// refresh during Generate resumes with the description intact (plan §10).
//
// v2 since the Describe path (2026-09-27): the step names and the data shape
// changed, so a v1 draft is not read — its profile, if any, already exists and
// the dashboard is where its owner continues.

const DRAFT_KEY = 'portvilla:onboarding:v2';

export interface OnboardingDraft {
  step: OnboardingStep;
  path: OnboardingPath;
  data: OnboardingData;
  profileCreated: boolean;
}

export function readDraft(): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    if (!isOnboardingStep(parsed.step) || !parsed.data) return null;
    const data: OnboardingData = {
      ...INITIAL_DATA,
      ...parsed.data,
      identity: { ...INITIAL_DATA.identity, ...parsed.data.identity },
    };
    return {
      // Review without its draft has nothing to show: draft again.
      step: parsed.step === 'review' && !data.generated ? 'generate' : parsed.step,
      path: isOnboardingPath(parsed.path) ? parsed.path : 'generated',
      data,
      profileCreated: parsed.profileCreated === true,
    };
  } catch {
    // A corrupt or unavailable draft must never block onboarding.
    return null;
  }
}

export function writeDraft(draft: OnboardingDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Private mode / quota — the flow still works, it just won't resume.
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* nothing to clean up */
  }
}
