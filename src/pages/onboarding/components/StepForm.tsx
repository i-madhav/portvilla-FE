import type { ReactNode } from 'react';
import type { OnboardingFlow } from '../hooks/useOnboardingFlow';

/** What every step receives: the flow, and nothing it keeps to itself. */
export interface StepProps {
  flow: OnboardingFlow;
}

/** A step's form. Enter and the Continue button both run `onSubmit`, else the flow's own `next`. */
export function StepForm({ flow, onSubmit, children }: StepProps & { onSubmit?: () => void; children: ReactNode }) {
  return (
    <form
      className="pv-step-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (flow.busy) return;
        if (onSubmit) onSubmit();
        else void flow.next();
      }}
    >
      {children}
    </form>
  );
}
