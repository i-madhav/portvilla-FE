import { Button, Notice, type IconName } from '@shared-components/ui';
import type { OnboardingFlow } from '../hooks/useOnboardingFlow';
import { isStepEmpty } from '../lib/stepRules';

interface StepActionsProps {
  flow: OnboardingFlow;
  /** Overrides "Continue" / "Skip for now". */
  label?: string;
  /** Set when Continue starts AI work: the button takes the violet tier. */
  actionIcon?: IconName;
  /** Offered once there is a profile to finish with. */
  allowFinish?: boolean;
  /** The step's own work is running (an upload, a check). */
  waiting?: boolean;
}

/**
 * The bar at the foot of every step: Back, finish early, Continue, always in
 * the same places. It submits the step's form, and is never disabled for an
 * unfinished step — pressing it says what is missing. An empty optional step
 * says "Skip for now"; a step with content can only be continued, so nothing
 * typed is skipped past.
 */
export function StepActions({ flow, label, actionIcon, allowFinish = false, waiting = false }: StepActionsProps) {
  const { busy } = flow;
  const empty = isStepEmpty(flow.step, flow.data);
  const text = label ?? (empty ? 'Skip for now' : 'Continue');
  const loading = busy || waiting;

  return (
    <div className="pv-step-actions">
      {flow.problem ? <Notice tone="error">{flow.problem}</Notice> : null}
      <div className="pv-step-actions-row">
        {flow.back ? <Button variant="tertiary" size="lg" icon="chevron-left" onClick={flow.back} disabled={busy}>Back</Button> : null}
        <span className="pv-spacer" />
        {allowFinish ? <Button variant="tertiary" size="lg" onClick={() => void flow.finish()} disabled={loading}>Finish later</Button> : null}
        {actionIcon
          ? <Button type="submit" variant="action" size="lg" icon={actionIcon} loading={loading}>{text}</Button>
          : <Button type="submit" variant="primary" size="lg" loading={loading}>{text}</Button>}
      </div>
    </div>
  );
}
