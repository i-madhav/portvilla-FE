import { useState, useCallback, useEffect, useRef } from 'react';
import { useCreateProfile, useUpdateProfile } from '@api-hooks/profile/useProfileHooks';
import type { GeneratedSection, ProfileDraftResponseDto } from '@typings/profileApi';
import { acceptPayload } from '@app/lib/profile/draft';
import { INITIAL_DATA, type OnboardingData } from '../lib/onboardingData';
import { clearDraft, readDraft, writeDraft } from '../lib/draftStorage';
import { buildCreatePayload, patchBodyFor } from '../lib/payloads';
import {
  createStepOf,
  firstStepAfterAccount,
  nearestStep,
  previousStep,
  stepIndex,
  stepsFor,
  type OnboardingPath,
  type OnboardingStep,
  type StepDef,
} from '../lib/steps';

export interface UseOnboardingFlow {
  step: OnboardingStep;
  path: OnboardingPath;
  /** Steps of the current path for the selected entity type, in order. */
  steps: StepDef[];
  data: OnboardingData;
  profileCreated: boolean;
  isCommitting: boolean;
  /** Set when the username collided at create time — sends the owner back to `account`. */
  usernameError: string | null;
  patch: (partial: Partial<OnboardingData>) => void;
  goTo: (step: OnboardingStep) => void;
  /** `null` on the first step. */
  goBack: (() => void) | null;
  /** Describe ↔ the manual steps, carrying everything typed so far. */
  switchPath: (path: OnboardingPath) => void;
  /** Persists the step's data, then advances. Stays put on failure. */
  commitAndAdvance: (partial: Partial<OnboardingData>) => Promise<void>;
  /** Persists the step's data, then leaves setup for the dashboard. */
  finish: (partial: Partial<OnboardingData>) => Promise<void>;
  /** Generate → Review with the draft that came back. */
  recordDraft: (result: ProfileDraftResponseDto) => void;
  /** Review → Generate: throw the draft away and draft again. */
  regenerate: () => void;
  /** Accept the chosen sections through `PATCH /profiles/me`, then leave. */
  acceptDraft: (sections: GeneratedSection[]) => Promise<void>;
  /** Leave setup without saving anything more — "Fix by hand". */
  exit: (destination?: string) => void;
  clearUsernameError: () => void;
}

/**
 * Setup's state machine (plan §10): which path, which step, what has been
 * typed, and when to create or patch the profile. The step table, the stored
 * draft and the request bodies are in `../lib`; this hook only sequences them.
 *
 * `onExit` receives where to go when setup ends — the dashboard by default.
 */
export function useOnboardingFlow(onExit: (destination?: string) => void): UseOnboardingFlow {
  const restored = useRef(readDraft()).current;

  const [requestedStep, setStep] = useState<OnboardingStep>(restored?.step ?? 'account');
  const [path, setPath] = useState<OnboardingPath>(restored?.path ?? 'generated');
  const [data, setData] = useState<OnboardingData>(restored?.data ?? INITIAL_DATA);
  const [profileCreated, setProfileCreated] = useState(restored?.profileCreated ?? false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const createMutation = useCreateProfile();
  const updateMutation = useUpdateProfile();

  const steps = stepsFor(path, data.identity.entityType);
  // Derived, not synced: if the entity type drops the step the owner is on
  // (Individual → Company on Resume), they see the next step that applies.
  const step = nearestStep(requestedStep, path, steps);

  useEffect(() => {
    writeDraft({ step, path, data, profileCreated });
  }, [step, path, data, profileCreated]);

  const patch = useCallback((partial: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...partial }));
  }, []);

  const previous = previousStep(step, steps);

  const persist = useCallback(
    async (current: OnboardingStep, next: OnboardingData): Promise<boolean> => {
      if (current === createStepOf(path) && !profileCreated) {
        try {
          await createMutation.mutateAsync(buildCreatePayload(next));
          setProfileCreated(true);
        } catch (err) {
          const e = err as { status?: number };
          // The username was free when checked and taken by the time we
          // created. Send the owner to the field that owns the problem.
          if (e.status === 409) {
            setUsernameError('That username was just taken. Try another.');
            setStep('account');
            return false;
          }
          throw err;
        }
        return true;
      }

      if (!profileCreated) return true; // pre-create steps have nothing to PATCH yet

      const body = patchBodyFor(current, next);
      if (body) await updateMutation.mutateAsync(body);
      return true;
    },
    [path, profileCreated, createMutation, updateMutation],
  );

  const exit = useCallback(
    (destination?: string) => {
      clearDraft();
      onExit(destination);
    },
    [onExit],
  );

  const commitAndAdvance = useCallback(
    async (partial: Partial<OnboardingData>) => {
      const next = { ...data, ...partial };
      setData(next);

      try {
        if (!(await persist(step, next))) return;
      } catch {
        // The mutation hooks already toast. Stay on the step so the owner can
        // retry — advancing would silently drop what they just entered.
        return;
      }

      const i = stepIndex(step, steps);
      if (i < steps.length - 1) setStep(steps[i + 1].key);
    },
    [data, step, persist, steps],
  );

  const finish = useCallback(
    async (partial: Partial<OnboardingData>) => {
      const next = { ...data, ...partial };
      setData(next);
      try {
        await persist(step, next);
      } catch {
        return;
      }
      exit();
    },
    [data, step, persist, exit],
  );

  const acceptDraft = useCallback(
    async (sections: GeneratedSection[]) => {
      if (!data.generated) return;
      try {
        await updateMutation.mutateAsync(acceptPayload(data.generated.draft, sections, data.description.trim()));
      } catch {
        return; // toasted; the review stays up so nothing is lost
      }
      exit();
    },
    [data.generated, data.description, updateMutation, exit],
  );

  return {
    step,
    path,
    steps,
    data,
    profileCreated,
    isCommitting: createMutation.isPending || updateMutation.isPending,
    usernameError,
    patch,
    goTo: setStep,
    goBack: previous ? () => setStep(previous) : null,
    switchPath: useCallback((next: OnboardingPath) => {
      setPath(next);
      setStep(firstStepAfterAccount(next));
    }, []),
    commitAndAdvance,
    finish,
    recordDraft: useCallback((result: ProfileDraftResponseDto) => {
      setData((prev) => ({ ...prev, generated: result }));
      setStep('review');
    }, []),
    regenerate: useCallback(() => {
      setData((prev) => ({ ...prev, generated: null }));
      setStep('generate');
    }, []),
    acceptDraft,
    exit,
    clearUsernameError: useCallback(() => setUsernameError(null), []),
  };
}
