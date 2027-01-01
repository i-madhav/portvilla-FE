import { Meter } from '@shared-components/ui';

/** Where setup stands, for screens without the ink panel that lists the steps. */
export function StepProgress({ index, total, label }: { index: number; total: number; label: string }) {
  return (
    <div className="pv-step-progress">
      <p className="pv-small pv-tabular">Step {index + 1} of {total} · <span className="pv-strong">{label}</span></p>
      <Meter value={(index + 1) / total} label={`Setup progress: step ${index + 1} of ${total}`} />
    </div>
  );
}
