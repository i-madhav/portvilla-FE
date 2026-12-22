import type { EntityType } from '@typings/profileApi';
import { EntityType as Entity } from '@typings/profileApi';

// ─── The two ways through setup ──────────────────────────────────────────────
// Plan §10. The generated path is the default: one description, one draft, one
// review. The manual path is the original step-by-step flow, still the only
// home of the résumé upload. Both start at the account step.

export type OnboardingStep =
  | 'account'
  | 'describe'
  | 'generate'
  | 'review'
  | 'identity'
  | 'resume'
  | 'skills'
  | 'journey'
  | 'work'
  | 'contact';

export type OnboardingPath = 'generated' | 'manual';

export interface StepDef {
  key: OnboardingStep;
  label: string;
}

const STEP_LABELS: Record<OnboardingStep, string> = {
  account: 'Agent link',
  describe: 'Describe',
  generate: 'Draft',
  review: 'Review',
  identity: 'The essentials',
  resume: 'Résumé',
  skills: 'Expertise',
  journey: 'Experience',
  work: 'Work',
  contact: 'Contact',
};

interface PathDef {
  steps: readonly OnboardingStep[];
  /** The step that creates the profile; every later step PATCHes it. */
  createAt: OnboardingStep;
}

/** Each path as data: its steps in order, and where the profile is created. */
const PATHS: Record<OnboardingPath, PathDef> = {
  generated: { steps: ['account', 'describe', 'generate', 'review'], createAt: 'describe' },
  manual: { steps: ['account', 'identity', 'resume', 'skills', 'journey', 'work', 'contact'], createAt: 'identity' },
};

/**
 * Steps a visitor passes through but never returns to. Going back from Review
 * lands on Describe: stepping back onto Generate would pay for a new draft.
 */
const TRANSIENT_STEPS: ReadonlySet<OnboardingStep> = new Set<OnboardingStep>(['generate']);

export function isOnboardingStep(value: unknown): value is OnboardingStep {
  return typeof value === 'string' && Object.hasOwn(STEP_LABELS, value);
}

export function isOnboardingPath(value: unknown): value is OnboardingPath {
  return typeof value === 'string' && Object.hasOwn(PATHS, value);
}

/**
 * The steps of `path` for this entity type, in order. `resume` parses a CV,
 * which only a person has, so it is dropped for every other entity type
 * rather than shown and skipped.
 */
export function stepsFor(path: OnboardingPath, entityType: EntityType): StepDef[] {
  return PATHS[path].steps
    .filter((key) => key !== 'resume' || entityType === Entity.Individual)
    .map((key) => ({ key, label: STEP_LABELS[key] }));
}

export function createStepOf(path: OnboardingPath): OnboardingStep {
  return PATHS[path].createAt;
}

/** Where a path starts once the account step is behind it. */
export function firstStepAfterAccount(path: OnboardingPath): OnboardingStep {
  return PATHS[path].steps[1];
}

export function stepIndex(step: OnboardingStep, steps: readonly StepDef[]): number {
  return steps.findIndex((s) => s.key === step);
}

/** The step Back goes to, skipping transient ones; `null` on the first step. */
export function previousStep(step: OnboardingStep, steps: readonly StepDef[]): OnboardingStep | null {
  for (let i = stepIndex(step, steps) - 1; i >= 0; i -= 1) {
    if (!TRANSIENT_STEPS.has(steps[i].key)) return steps[i].key;
  }
  return null;
}

/**
 * The step to show when `step` is not on `path` for this entity type — the
 * owner switched from Individual to Company while on Resume. Forward to the
 * next step of the path that still applies, never stranded.
 */
export function nearestStep(step: OnboardingStep, path: OnboardingPath, steps: readonly StepDef[]): OnboardingStep {
  if (steps.some((s) => s.key === step)) return step;
  const full = PATHS[path].steps;
  const next = full.slice(full.indexOf(step) + 1).find((key) => steps.some((s) => s.key === key));
  return next ?? steps[steps.length - 1].key;
}

/** The other path, when only it has `step`: how browser Back crosses a switch. */
export function pathWith(step: OnboardingStep, current: OnboardingPath): OnboardingPath {
  if (PATHS[current].steps.includes(step)) return current;
  return current === 'generated' ? 'manual' : 'generated';
}
