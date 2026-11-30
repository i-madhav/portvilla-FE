import { Button } from './Button';
import { Icon } from './Icon';

/** Inline and recoverable: the surrounding view keeps working while this one
 *  region reports what failed and offers the retry. */
export function ErrorState({ title, reason, onRetry, retrying = false }: {
  title: string;
  reason: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  return (
    <div className="pv-error-inline" role="alert">
      <span className="pv-state-icon"><Icon name="alert" size="lg" /></span>
      <div className="pv-error-copy">
        <h3 className="pv-h3">{title}</h3>
        <p className="pv-small">{reason}</p>
      </div>
      <Button icon="refresh" loading={retrying} onClick={onRetry}>Try again</Button>
    </div>
  );
}
