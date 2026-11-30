import { Icon } from '@shared-components/ui';
import type { OnboardingPath, StepDef } from '../lib/steps';

interface SetupAsideProps {
  steps: readonly StepDef[];
  currentIndex: number;
  path: OnboardingPath;
}

const PATH_LEDE: Record<OnboardingPath, string> = {
  generated: 'One description becomes a slide-ready draft. You review every section, and only the ones you accept are saved.',
  manual: 'Fill in what your agent should know, one part at a time. Skip anything and add it later from the dashboard.',
};

/**
 * The ink panel beside setup: the whole route up front, where they are on it,
 * and the promise that leaving is safe. Seeing every step is what lets someone
 * judge how long this takes before they commit to it.
 */
export function SetupAside({ steps, currentIndex, path }: SetupAsideProps) {
  return (
    <>
      <div className="pv-split-copy">
        <p className="pv-eyebrow">Agent setup</p>
        <p className="pv-h2">Set up the agent that answers for you.</p>
        <p className="pv-body">{PATH_LEDE[path]}</p>
      </div>

      <ol className="pv-steps" aria-label="Setup steps">
        {steps.map((step, index) => {
          const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'next';
          return (
            <li key={step.key} className="pv-steps-item" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="pv-steps-mark" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size="sm" /> : <span className="pv-tabular">{index + 1}</span>}
              </span>
              <span className="pv-steps-label">{step.label}</span>
              {state === 'done' ? <span className="pv-sr"> — done</span> : null}
            </li>
          );
        })}
      </ol>

      <p className="pv-small">Saved on this device as you go — close the tab and pick up where you left off.</p>
    </>
  );
}
