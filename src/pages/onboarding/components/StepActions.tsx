import { Button } from '@shared-components/ui';

interface StepActionsProps {
  continueLabel?: string;
  onSkip?: () => void;
  skipLabel?: string;
  onFinishNow?: () => void;
  disabled?: boolean;
  busy?: boolean;
  disabledHint?: string;
}

export function StepActions({
  continueLabel = 'Continue',
  onSkip,
  skipLabel = 'Skip for now',
  onFinishNow,
  disabled = false,
  busy = false,
  disabledHint,
}: StepActionsProps) {
  return (
    <div className="pv-step-actions">
      <div className="pv-step-actions-row">
        <Button type="submit" variant="primary" size="lg" loading={busy} disabled={disabled}>{continueLabel}</Button>
        {onSkip ? <Button size="lg" onClick={onSkip} disabled={busy}>{skipLabel}</Button> : null}
      </div>
      {disabled && disabledHint ? <p className="pv-small">{disabledHint}</p> : null}
      {onFinishNow ? (
        <Button variant="tertiary" onClick={onFinishNow} disabled={busy}>Finish setup — I’ll add the rest later</Button>
      ) : null}
    </div>
  );
}
