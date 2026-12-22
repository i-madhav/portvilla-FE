import { Icon } from '@shared-components/ui';
import type { OnboardingFlow } from '../hooks/useOnboardingFlow';
import { stepIndex, type OnboardingPath } from '../lib/steps';

const PATH_LEDE: Record<OnboardingPath, string> = {
  generated: 'One description becomes a slide-ready draft. You review every section, and only the ones you accept are saved.',
  manual: 'Fill in what your agent should know, one part at a time. Skip anything and add it later from the dashboard.',
};

/**
 * The ink panel beside every step: what setup is for, and the way through it.
 * A step already reached is a button, so going back three steps is one click.
 */
export function SetupAside({ flow }: { flow: OnboardingFlow }) {
  const currentIndex = stepIndex(flow.step, flow.steps);

  return (
    <>
      <div className="pv-split-copy">
        <p className="pv-eyebrow">Agent setup</p>
        <p className="pv-h2">Set up the agent that answers for you.</p>
        <p className="pv-body">{PATH_LEDE[flow.path]}</p>
      </div>

      <ol className="pv-steps" aria-label="Setup steps">
        {flow.steps.map((step, index) => {
          const state = index === currentIndex ? 'current' : flow.canOpen(step.key) ? 'done' : 'next';
          const content = (
            <>
              <span className="pv-steps-mark" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size="sm" /> : <span className="pv-tabular">{index + 1}</span>}
              </span>
              <span className="pv-steps-label">{step.label}</span>
            </>
          );
          return (
            <li key={step.key} aria-current={state === 'current' ? 'step' : undefined}>
              {state === 'done' ? (
                <button type="button" className="pv-steps-item pv-focusable" data-state={state} disabled={flow.busy} onClick={() => flow.goTo(step.key)}>
                  {content}<span className="pv-sr"> — reached, open again</span>
                </button>
              ) : (
                <span className="pv-steps-item" data-state={state}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>

      <p className="pv-small">Everything you type is kept on this device. Close the tab and pick up where you left off.</p>
    </>
  );
}
