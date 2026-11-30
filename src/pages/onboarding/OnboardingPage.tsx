import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@stores/store';
import { ROUTES } from '@routes/index';
import { useOwnProfileQuery } from '@api-hooks/profile/useProfileHooks';
import type { ResumeSuggestionsDto } from '@typings/profileApi';
import { Panel, Skeleton, SplitShell } from '@shared-components/ui';

import './onboarding.css';
import { SetupAside } from './components/SetupAside';
import { StepIndicator } from './components/StepIndicator';
import { AccountStep } from './steps/AccountStep';
import { DescribeStep, type DescribeValues } from './steps/DescribeStep';
import { GenerateStep } from './steps/GenerateStep';
import { ReviewStep } from './steps/ReviewStep';
import { IdentityStep } from './steps/IdentityStep';
import { ResumeStep } from './steps/ResumeStep';
import { SkillsStep } from './steps/SkillsStep';
import { JourneyStep } from './steps/JourneyStep';
import { WorkStep } from './steps/WorkStep';
import { ContactStep } from './steps/ContactStep';
import { useOnboardingFlow } from './hooks/useOnboardingFlow';
import { stepIndex } from './lib/steps';

const EMPTY_SUGGESTIONS: ResumeSuggestionsDto = {
  identity: null,
  capabilities: [],
  timeline: [],
  works: [],
};

/**
 * The setup flow: one step at a time on the paper side, the whole route on
 * the ink side, saving as it goes.
 * Two paths after the account step (plan §10): Describe → Generate → Review,
 * or the manual steps, each reachable from the other.
 */
export function OnboardingPage() {
  const navigate = useNavigate();
  const { accessToken } = useAppSelector((s) => s.auth);
  const profileState = useAppSelector((s) => s.profile);

  const { isLoading: isBootstrapping } = useOwnProfileQuery(!!accessToken);

  const [suggestions, setSuggestions] = useState<ResumeSuggestionsDto>(EMPTY_SUGGESTIONS);

  const leave = useCallback(
    (destination: string = ROUTES.DASHBOARD) => navigate(destination, { replace: true }),
    [navigate],
  );
  const flow = useOnboardingFlow(leave);

  useEffect(() => {
    if (!accessToken) navigate(ROUTES.LOGIN, { replace: true });
  }, [accessToken, navigate]);

  // A profile that exists while this setup never created one means onboarding
  // is done (or was done on another device) — the dashboard is where they
  // belong. When this setup *did* create it (Describe or Identity), the rest
  // of the flow is still working on it. The flow's own state decides, not a
  // re-read of storage: the store learns about a new profile a moment before
  // the stored draft does, and `isCommitting` covers exactly that moment.
  const { profileCreated, isCommitting, exit } = flow;
  useEffect(() => {
    if (isBootstrapping) return;
    if (profileState.exists && !profileCreated && !isCommitting) exit();
  }, [isBootstrapping, profileState.exists, profileCreated, isCommitting, exit]);

  const applySuggestions = useCallback(
    (s: ResumeSuggestionsDto) => {
      setSuggestions(s);
      // Identity hints are the only part safe to merge without review: they fill
      // fields the user left blank and never overwrite something they typed.
      if (s.identity) {
        flow.patch({
          identity: {
            ...flow.data.identity,
            tagline: flow.data.identity.tagline || s.identity.tagline || '',
            bio: flow.data.identity.bio || s.identity.bio || '',
            location: flow.data.identity.location || s.identity.location || '',
            industry: flow.data.identity.industry || s.identity.industry || '',
          },
        });
      }
      flow.goTo('skills');
    },
    [flow],
  );

  if (!accessToken || isBootstrapping) {
    return (
      <SplitShell label="Agent setup" aside={null}>
        <Panel className="pv-onboarding-card" aria-busy="true" aria-label="Loading">
          <div className="pv-step-form">
            <Skeleton width="40%" height={12} shape="pill" />
            <Skeleton width="80%" height={38} shape="pill" />
            <Skeleton height={44} shape="tile" />
            <Skeleton height={44} shape="tile" />
          </div>
        </Panel>
      </SplitShell>
    );
  }

  const index = stepIndex(flow.step, flow.steps);
  const busy = flow.isCommitting;
  const data = flow.data;
  const describeValues: DescribeValues = {
    entityType: data.identity.entityType,
    name: data.identity.name,
    description: data.description,
  };
  const withDescribeValues = (values: DescribeValues) => ({
    identity: { ...data.identity, entityType: values.entityType, name: values.name },
    description: values.description,
  });

  return (
    // The review shows a whole deck, so the column widens to the public one.
    <SplitShell
      label="Agent setup"
      width={flow.step === 'review' ? 'wide' : 'form'}
      aside={<SetupAside steps={flow.steps} currentIndex={index} path={flow.path} />}
    >
      <Panel as="section" className="pv-onboarding-card" aria-label={flow.steps[index].label}>
        <StepIndicator
          currentIndex={index}
          total={flow.steps.length}
          label={flow.steps[index].label}
          onBack={flow.goBack ?? undefined}
        />

        {flow.step === 'account' && (
          <AccountStep
            username={data.username}
            visibility={data.visibility}
            protectedPassword={data.protectedPassword}
            externalError={flow.usernameError}
            onClearExternalError={flow.clearUsernameError}
            busy={busy}
            onContinue={(v) => void flow.commitAndAdvance(v)}
          />
        )}

        {flow.step === 'describe' && (
          <DescribeStep
            initial={describeValues}
            busy={busy}
            onContinue={(values) => void flow.commitAndAdvance(withDescribeValues(values))}
            onManual={(values) => {
              flow.patch(withDescribeValues(values));
              flow.switchPath('manual');
            }}
          />
        )}

        {flow.step === 'generate' && (
          <GenerateStep
            description={data.description}
            onGenerated={flow.recordDraft}
            onManual={() => flow.switchPath('manual')}
          />
        )}

        {flow.step === 'review' && data.generated && (
          <ReviewStep
            result={data.generated}
            profile={profileState.data}
            accepting={busy}
            onAccept={(sections) => void flow.acceptDraft(sections)}
            onRegenerate={flow.regenerate}
            onFixByHand={() => flow.exit(ROUTES.KNOWLEDGE)}
          />
        )}

        {flow.step === 'identity' && (
          <IdentityStep
            initial={data.identity}
            busy={busy}
            onContinue={(identity) => void flow.commitAndAdvance({ identity })}
            onDescribeInstead={(identity) => {
              flow.patch({ identity });
              flow.switchPath('generated');
            }}
          />
        )}

        {flow.step === 'resume' && (
          <ResumeStep
            onSuggestions={applySuggestions}
            onSkip={() => flow.goTo('skills')}
            onFinishNow={() => void flow.finish({})}
          />
        )}

        {flow.step === 'skills' && (
          <SkillsStep
            initial={data.capabilities}
            suggested={suggestions.capabilities.map((c) => c.name)}
            busy={busy}
            onContinue={(capabilities) => void flow.commitAndAdvance({ capabilities })}
            onSkip={() => flow.goTo('journey')}
            onFinishNow={() => void flow.finish({})}
          />
        )}

        {flow.step === 'journey' && (
          <JourneyStep
            entityType={data.identity.entityType}
            initial={data.timeline}
            suggested={suggestions.timeline}
            busy={busy}
            onContinue={(timeline) => void flow.commitAndAdvance({ timeline })}
            onSkip={() => flow.goTo('work')}
            onFinishNow={() => void flow.finish({})}
          />
        )}

        {flow.step === 'work' && (
          <WorkStep
            entityType={data.identity.entityType}
            initial={data.works}
            suggested={suggestions.works}
            busy={busy}
            onContinue={(works) => void flow.commitAndAdvance({ works })}
            onSkip={() => flow.goTo('contact')}
            onFinishNow={() => void flow.finish({})}
          />
        )}

        {flow.step === 'contact' && (
          <ContactStep
            initial={data.social}
            busy={busy}
            onSubmit={(social) => void flow.finish({ social })}
          />
        )}
      </Panel>
    </SplitShell>
  );
}
