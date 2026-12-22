import { Button, Meter } from '@shared-components/ui';

interface StepIndicatorProps {
  currentIndex: number;
  total: number;
  label: string;
  onBack?: () => void;
}

/**
 * Compact progress: "Step 2 of 7 · About you" plus a bar. Fill is
 * `(index + 1) / total`, so the first step already shows progress instead of
 * telling the user they have done nothing at the moment they started.
 * At ≥1024px the split shell's step list carries the count, so only Back shows.
 */
export function StepIndicator({ currentIndex, total, label, onBack }: StepIndicatorProps) {
  return (
    <div className="pv-step-indicator" data-back={onBack ? 'true' : 'false'}>
      <div className="pv-step-indicator-row">
        {onBack ? <Button variant="tertiary" icon="chevron-left" onClick={onBack}>Back</Button> : <span />}
        <p className="pv-small pv-tabular pv-step-indicator-count">
          Step {currentIndex + 1} of {total} · <span className="pv-strong">{label}</span>
        </p>
      </div>
      <Meter value={(currentIndex + 1) / total} label={`Setup progress: step ${currentIndex + 1} of ${total}`} />
    </div>
  );
}
