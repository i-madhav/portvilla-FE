import { INITIAL_DATA, type OnboardingData } from './onboardingData';
import { isOnboardingPath, isOnboardingStep, type OnboardingPath, type OnboardingStep } from './steps';

// ─── Draft persistence ───────────────────────────────────────────────────────
// Setup survives a refresh: the profile is created early so later steps PATCH
// real rows, and the answers, the path and the current step are kept here.
//
// v3 (2026-12-22): one draft per account, so a second person signing in on this
// browser never resumes the first one's, and no access password. v2 held both
// in one shared key; it is deleted, not migrated, because it cannot say whose
// it is.

const KEY_PREFIX = 'portvilla:onboarding:v3:';
const RETIRED_KEY = 'portvilla:onboarding:v2';

export interface OnboardingDraft {
  step: OnboardingStep;
  /** The furthest step reached; every step up to it can be opened again. */
  furthest: OnboardingStep;
  path: OnboardingPath;
  data: OnboardingData;
  profileCreated: boolean;
}

export function readDraft(userId: string): OnboardingDraft | null {
  try {
    localStorage.removeItem(RETIRED_KEY);
    const raw = localStorage.getItem(KEY_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    if (!isOnboardingStep(parsed.step) || !parsed.data) return null;
    return {
      step: parsed.step,
      furthest: isOnboardingStep(parsed.furthest) ? parsed.furthest : parsed.step,
      path: isOnboardingPath(parsed.path) ? parsed.path : 'generated',
      data: {
        ...INITIAL_DATA,
        ...parsed.data,
        identity: { ...INITIAL_DATA.identity, ...parsed.data.identity },
      },
      profileCreated: parsed.profileCreated === true,
    };
  } catch {
    // A corrupt or unavailable draft must never block onboarding.
    return null;
  }
}

export function writeDraft(userId: string, draft: OnboardingDraft): void {
  try {
    const data: OnboardingData = { ...draft.data, protectedPassword: '' };
    localStorage.setItem(KEY_PREFIX + userId, JSON.stringify({ ...draft, data }));
  } catch {
    // Private mode / quota — the flow still works, it just won't resume.
  }
}

export function clearDraft(userId: string): void {
  try {
    localStorage.removeItem(KEY_PREFIX + userId);
  } catch {
    /* nothing to clean up */
  }
}
