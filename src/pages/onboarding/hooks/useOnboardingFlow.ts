import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { useAppSelector } from '@stores/store';
import { useCreateProfile, useGenerateProfile, useUpdateProfile } from '@api-hooks/profile/useProfileHooks';
import { useToast } from '@app/providers/toast';
import { isApiError, isCanceled } from '@app/lib/api';
import type { GeneratedSection, ResumeSuggestionsDto, UpdateProfilePayload } from '@typings/profileApi';
import { acceptPayload, generationErrorMessage } from '@app/lib/profile/draft';
import { clearDraft, readDraft, writeDraft } from '../lib/draftStorage';
import { INITIAL_DATA, adoptSavedKeys, mergeResume, type OnboardingData } from '../lib/onboardingData';
import { buildCreatePayload, patchBodyFor } from '../lib/payloads';
import { stepProblem } from '../lib/stepRules';
import {
  createStepOf,
  firstStepAfterAccount,
  isOnboardingStep,
  nearestStep,
  pathWith,
  previousStep,
  stepIndex,
  stepsFor,
  type OnboardingPath,
  type OnboardingStep,
  type StepDef,
} from '../lib/steps';

export type Generation =
  | { state: 'idle' }
  | { state: 'running'; startedAt: number }
  | { state: 'failed'; message: string };

export interface OnboardingFlow {
  step: OnboardingStep;
  path: OnboardingPath;
  steps: StepDef[];
  data: OnboardingData;
  /** The address is fixed and later steps save to a real profile. */
  profileCreated: boolean;
  /** A save is under way. */
  busy: boolean;
  /** Setup is over: show the live agent instead of a step. */
  done: boolean;

  /** Write to the draft. Call it on every change; nothing typed is ever only in a component. */
  patch: (partial: Partial<OnboardingData>) => void;
  /** Why the step cannot continue. Set by Continue, cleared by fixing it. */
  problem: string | null;
  /** The server refused the address; the Account step shows this on its field. */
  usernameError: string | null;

  /** Continue: check the step, save it, move on. */
  next: () => Promise<void>;
  back: (() => void) | null;
  /** Open a step already reached. */
  goTo: (step: OnboardingStep) => void;
  canOpen: (step: OnboardingStep) => boolean;
  switchPath: (path: OnboardingPath) => void;
  /** Save everything typed so far and end setup. */
  finish: () => Promise<void>;
  /** Fill blanks from a résumé. The owner stays on the step to see what was found. */
  applyResume: (found: ResumeSuggestionsDto) => void;

  generation: Generation;
  /** Draft (again) from the current description. Costs a generation: call only on a click. */
  generate: () => void;
  cancelGeneration: () => void;
  /** Save the chosen sections of the draft, then end setup or open the editor. */
  acceptDraft: (sections: GeneratedSection[], then: 'done' | 'edit') => Promise<void>;
  leave: (destination?: string) => void;
}

const urlFor = (step: OnboardingStep) => `${ROUTES.ONBOARDING}/${step}`;

/** Everything the manual path saves, checked and sent together at its end. */
const FINISH_ORDER: readonly OnboardingStep[] = ['account', 'identity', 'skills', 'journey', 'work', 'contact'];

/**
 * The setup wizard's state: one draft, one address per step, one way to save.
 *
 * The profile is created at the first step that has a name (Describe, or The
 * essentials), not at the end, so an abandoned tab costs one step rather than
 * all of them. Everything typed lives in `data` from the first keystroke.
 */
export function useOnboardingFlow(userId: string, hasProfile: boolean): OnboardingFlow {
  const navigate = useNavigate();
  const { step: urlStep } = useParams();
  const { showToast } = useToast();
  const saved = useAppSelector((state) => state.profile.data);

  const restored = useRef(readDraft(userId)).current;
  const [path, setPath] = useState<OnboardingPath>(restored?.path ?? 'generated');
  const [data, setData] = useState<OnboardingData>(restored?.data ?? INITIAL_DATA);
  const [furthest, setFurthest] = useState<OnboardingStep>(restored?.furthest ?? 'account');
  const [profileCreated, setProfileCreated] = useState(hasProfile && (restored?.profileCreated ?? false));
  /** The step whose problems are being shown: the one Continue or Finish stopped at. */
  const [attempted, setAttempted] = useState<OnboardingStep | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [generation, setGeneration] = useState<Generation>({ state: 'idle' });
  const [done, setDone] = useState(false);

  // Async work outlives the render that started it and must read the draft as
  // it is now, not as it was.
  const latest = useRef(data);
  const abort = useRef<AbortController | null>(null);
  /** The description being drafted right now; `null` when nothing is. */
  const draftingFrom = useRef<string | null>(null);

  const createMutation = useCreateProfile();
  const updateMutation = useUpdateProfile();
  const generateMutation = useGenerateProfile();

  /** What the server has for visibility; `null` until the profile exists. */
  const savedVisibility = profileCreated ? saved?.visibility ?? data.visibility : null;

  // ── Where we are ──────────────────────────────────────────────────────────
  const steps = stepsFor(path, data.identity.entityType);
  const reach = stepIndex(nearestStep(furthest, path, steps), steps);
  const canOpen = (target: OnboardingStep) => {
    const index = stepIndex(target, steps);
    return index >= 0 && index <= reach;
  };

  const resolve = (): OnboardingStep => {
    const asked = isOnboardingStep(urlStep) ? urlStep : restored?.step ?? 'account';
    const wanted = canOpen(asked) ? asked : steps[Math.max(0, Math.min(reach, steps.length - 1))].key;
    // Drafting and Review are two views of one thing: whichever has content.
    if (wanted === 'review' && !data.generated) return 'generate';
    if (wanted === 'generate' && data.generated && generation.state === 'idle') return 'review';
    return wanted;
  };
  const step = resolve();

  useEffect(() => {
    if (done || urlStep === step) return;
    // Back can land on a step of the other path; follow it there.
    if (isOnboardingStep(urlStep) && pathWith(urlStep, path) !== path && profileCreatedOrFirst(urlStep)) {
      setPath(pathWith(urlStep, path));
      setFurthest(urlStep);
      return;
    }
    navigate(urlFor(step), { replace: true });
    // `profileCreatedOrFirst` reads state already listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStep, step, path, done, navigate]);

  /** Both paths' second steps are open to everyone; deeper ones need a profile. */
  function profileCreatedOrFirst(target: OnboardingStep): boolean {
    return firstStepAfterAccount(pathWith(target, path)) === target;
  }

  useEffect(() => { document.querySelector('.pv-split-main')?.scrollIntoView({ block: 'start' }); }, [step, done]);

  useEffect(() => {
    if (!done) writeDraft(userId, { step, furthest, path, data, profileCreated });
  }, [userId, step, furthest, path, data, profileCreated, done]);

  // ── Writing the draft ─────────────────────────────────────────────────────
  const patch = useCallback((partial: Partial<OnboardingData>) => {
    latest.current = { ...latest.current, ...partial };
    setData(latest.current);
    if (partial.username !== undefined) setUsernameError(null);
  }, []);

  const open = useCallback((target: OnboardingStep, among: readonly StepDef[]) => {
    setFurthest((current) => (stepIndex(target, among) > stepIndex(current, among) ? target : current));
    navigate(urlFor(target));
  }, [navigate]);

  // ── Saving ────────────────────────────────────────────────────────────────
  /** Save one step. False when the owner was sent somewhere to fix something. */
  const persist = async (current: OnboardingStep): Promise<boolean> => {
    const now = latest.current;
    if (!profileCreated) {
      if (current !== createStepOf(path)) return true; // nothing to save to yet
      if (stepProblem('account', now, null)) {
        // After a refresh: the password is never stored, so it is asked again.
        navigate(urlFor('account'));
        showToast({ type: 'info', title: 'Set the access password again', message: 'We never keep it on this device.' });
        return false;
      }
      try {
        await createMutation.mutateAsync(buildCreatePayload(now));
      } catch (error) {
        if (isApiError(error) && error.status === 409) {
          // The API answers 409 for two different things.
          if (/already exists/i.test(error.message)) leave(ROUTES.DASHBOARD);
          else {
            setUsernameError('That address was just taken. Try another.');
            navigate(urlFor('account'));
          }
        }
        return false; // the mutation hook has said why
      }
      setProfileCreated(true);
      patch({ protectedPassword: '' });
      return true;
    }

    const body = patchBodyFor(current, now, savedVisibility ?? now.visibility);
    if (!body) return true;
    try {
      patch(adoptSavedKeys(latest.current, await updateMutation.mutateAsync(body)));
    } catch {
      return false; // toasted; stay so nothing typed is left behind
    }
    if (current === 'account') patch({ protectedPassword: '' });
    return true;
  };

  const next = async () => {
    if (step === steps[steps.length - 1].key) return finish();
    if (stepProblem(step, latest.current, savedVisibility)) {
      setAttempted(step);
      return;
    }
    if (!(await persist(step))) return;
    if (step === 'describe') {
      // An unchanged description already has its draft: show it, don't buy another.
      const description = latest.current.description.trim();
      if (latest.current.generatedFrom === description) open('review', steps);
      // Browser Back leaves a draft being written: return to it, don't pay twice.
      else if (draftingFrom.current === description) open('generate', steps);
      else generate();
      return;
    }
    open(steps[stepIndex(step, steps) + 1].key, steps);
  };

  /**
   * Save several steps at once, plus `extra`. The step list lets an owner leave
   * a step without Continue, so the ends of setup send everything, not only the
   * step they are on. False when something was not saved.
   */
  const saveSteps = async (keys: readonly OnboardingStep[], extra: UpdateProfilePayload = {}): Promise<boolean> => {
    const now = latest.current;
    const blocked = keys.find((key) => stepProblem(key, now, savedVisibility));
    if (blocked) {
      setAttempted(blocked);
      if (blocked !== step) {
        open(blocked, steps);
        showToast({ type: 'info', title: 'One thing to finish first', message: stepProblem(blocked, now, savedVisibility) ?? '' });
      }
      return false;
    }
    const body = keys.reduce<UpdateProfilePayload>(
      (all, key) => ({ ...all, ...patchBodyFor(key, now, savedVisibility ?? now.visibility) }),
      extra,
    );
    try {
      await updateMutation.mutateAsync(body);
      return true;
    } catch {
      return false; // toasted; nothing is cleared, so nothing is lost
    }
  };

  const finish = async () => {
    if (await saveSteps(FINISH_ORDER)) end();
  };

  const end = () => {
    clearDraft(userId);
    setDone(true);
  };

  const leave = useCallback((destination: string = ROUTES.DASHBOARD) => {
    clearDraft(userId);
    navigate(destination, { replace: true });
  }, [userId, navigate]);

  // ── Drafting ──────────────────────────────────────────────────────────────
  const generate = () => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const description = latest.current.description.trim();
    draftingFrom.current = description;
    patch({ generated: null, generatedFrom: null });
    setGeneration({ state: 'running', startedAt: Date.now() });
    open('generate', steps);
    generateMutation.mutateAsync({ description, signal: controller.signal })
      .then((result) => {
        if (abort.current !== controller) return;
        draftingFrom.current = null;
        patch({ generated: result, generatedFrom: description });
        setGeneration({ state: 'idle' });
        setFurthest('review');
      })
      .catch((error: unknown) => {
        if (abort.current !== controller || isCanceled(error)) return;
        draftingFrom.current = null;
        setGeneration({ state: 'failed', message: generationErrorMessage(error) });
      });
  };

  const cancelGeneration = () => {
    abort.current?.abort();
    abort.current = null;
    draftingFrom.current = null;
    setGeneration({ state: 'idle' });
    navigate(urlFor('describe'));
  };

  useEffect(() => () => abort.current?.abort(), []);

  // A refresh would throw away a draft that is being paid for.
  const drafting = generation.state === 'running';
  useEffect(() => {
    if (!drafting) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [drafting]);

  const acceptDraft = async (sections: GeneratedSection[], then: 'done' | 'edit') => {
    const { generated, generatedFrom } = latest.current;
    if (!generated) return;
    if (!(await saveSteps(['account'], acceptPayload(generated.draft, sections, generatedFrom ?? '')))) return;
    if (then === 'edit') leave(ROUTES.KNOWLEDGE);
    else end();
  };

  const previous = previousStep(step, steps);

  return {
    step,
    path,
    steps,
    data,
    profileCreated,
    busy: createMutation.isPending || updateMutation.isPending,
    done,
    patch,
    problem: attempted === step ? stepProblem(step, data, savedVisibility) : null,
    usernameError,
    next,
    back: previous ? () => navigate(urlFor(previous)) : null,
    goTo: (target) => { if (canOpen(target)) navigate(urlFor(target)); },
    canOpen,
    switchPath: (target) => {
      const first = firstStepAfterAccount(target);
      setPath(target);
      setFurthest(first);
      navigate(urlFor(first));
    },
    finish,
    applyResume: (found) => patch(mergeResume(latest.current, found)),
    generation,
    generate,
    cancelGeneration,
    acceptDraft,
    leave,
  };
}
