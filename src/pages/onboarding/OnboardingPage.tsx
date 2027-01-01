import { useState, type ComponentType } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '@stores/store';
import { ROUTES } from '@routes/index';
import { useOwnProfileQuery } from '@api-hooks/profile/useProfileHooks';
import { isApiError, tokenSubject } from '@app/lib/api';
import { ErrorState, Panel, Skeleton, SplitShell } from '@shared-components/ui';

import './onboarding.css';
import { SetupAside } from './components/SetupAside';
import { StepProgress } from './components/StepProgress';
import type { StepProps } from './components/StepForm';
import { useOnboardingFlow } from './hooks/useOnboardingFlow';
import { readDraft } from './lib/draftStorage';
import { stepIndex, type OnboardingStep } from './lib/steps';
import { AccountStep } from './steps/AccountStep';
import { ContactStep } from './steps/ContactStep';
import { DescribeStep } from './steps/DescribeStep';
import { DoneStep } from './steps/DoneStep';
import { GenerateStep } from './steps/GenerateStep';
import { IdentityStep } from './steps/IdentityStep';
import { JourneyStep } from './steps/JourneyStep';
import { ResumeStep } from './steps/ResumeStep';
import { ReviewStep } from './steps/ReviewStep';
import { SkillsStep } from './steps/SkillsStep';
import { WorkStep } from './steps/WorkStep';

const STEPS: Record<OnboardingStep, ComponentType<StepProps>> = {
  account: AccountStep,
  describe: DescribeStep,
  generate: GenerateStep,
  review: ReviewStep,
  identity: IdentityStep,
  resume: ResumeStep,
  skills: SkillsStep,
  journey: JourneyStep,
  work: WorkStep,
  contact: ContactStep,
};

/**
 * Setup waits to know whether there is a profile. A 404 is the ordinary answer
 * for a new owner; any other failure says so, because starting setup during an
 * outage would let someone build a second profile over the first.
 */
export function OnboardingPage() {
  const { accessToken } = useAppSelector((state) => state.auth);
  const query = useOwnProfileQuery(Boolean(accessToken));
  const userId = tokenSubject(accessToken);

  if (!userId) return <Navigate to={ROUTES.LOGIN} replace />;

  const noProfile = isApiError(query.error) && query.error.status === 404;
  if (query.isLoading || (query.isError && !noProfile)) {
    return (
      <SplitShell label="Agent setup" aside={null}>
        <Panel className="pv-onboarding-card" aria-busy={query.isLoading || undefined}>
          {query.isError ? (
            <ErrorState
              title="Couldn’t open setup"
              reason="Your answers are safe on this device. Check your connection and try again."
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : (
            <div className="pv-step-form"><Skeleton width="60%" height={32} /><Skeleton height={44} /><Skeleton height={44} /></div>
          )}
        </Panel>
      </SplitShell>
    );
  }

  return <Setup key={userId} userId={userId} hasProfile={query.data !== undefined} />;
}

/**
 * A profile that this browser's draft did not create means setup is over, here
 * or on another device. Decided once, on arrival, and before the flow starts:
 * the profile this visit creates must not look like one, and the flow would
 * write a blank draft that keeps the owner in setup for good.
 */
function Setup({ userId, hasProfile }: { userId: string; hasProfile: boolean }) {
  const [over] = useState(() => hasProfile && !readDraft(userId)?.profileCreated);
  return over ? <Navigate to={ROUTES.DASHBOARD} replace /> : <SetupFlow userId={userId} hasProfile={hasProfile} />;
}

function SetupFlow({ userId, hasProfile }: { userId: string; hasProfile: boolean }) {
  const flow = useOnboardingFlow(userId, hasProfile);

  if (flow.done) return <DoneStep flow={flow} />;

  const Step = STEPS[flow.step];
  const index = stepIndex(flow.step, flow.steps);

  return (
    // The review shows a whole deck, so the column widens to the public one.
    <SplitShell label="Agent setup" width={flow.step === 'review' ? 'wide' : 'form'} aside={<SetupAside flow={flow} />}>
      <Panel as="section" className="pv-onboarding-card" aria-label={flow.steps[index].label}>
        <StepProgress index={index} total={flow.steps.length} label={flow.steps[index].label} />
        <Step key={flow.step} flow={flow} />
      </Panel>
    </SplitShell>
  );
}
