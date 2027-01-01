import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, Notice } from '@shared-components/ui';
import { GENERATION_TIMEOUT_MS } from '@app/lib/api/config';
import { StepHeader } from '../components/StepHeader';
import type { StepProps } from '../components/StepForm';

/** Past this the wait is unusual: drafts normally take under a minute. */
const TYPICAL_MS = 60_000;

/**
 * The wait while the draft is written, and what to do when none arrived. It only
 * renders `flow.generation`: a draft costs money, so nothing here starts one
 * without a click. No progress bar — the request reports nothing until it ends.
 */
export function GenerateStep({ flow }: StepProps) {
  const { generation } = flow;
  const top = useRef<HTMLDivElement>(null);

  // Each state replaces the button that had focus; this also announces the new one.
  useEffect(() => { top.current?.focus({ preventScroll: true }); }, [generation.state]);

  const header = (title: string, subtitle: string): ReactNode => (
    <div ref={top} tabIndex={-1} className="pv-generate-head"><StepHeader title={title} subtitle={subtitle} /></div>
  );

  if (generation.state === 'running') {
    return (
      <div className="pv-step-form">
        {header('Drafting your profile', 'AI is writing it from your description. You check it before any of it is added to your profile.')}
        <Waiting startedAt={generation.startedAt} />
        <div className="pv-step-actions">
          <div className="pv-step-actions-row">
            <Button size="lg" onClick={flow.cancelGeneration}>Cancel</Button>
          </div>
        </div>
      </div>
    );
  }

  const failed = generation.state === 'failed';

  return (
    <div className="pv-step-form">
      {failed
        ? header('The draft didn’t work', 'Your description is saved, so nothing is lost.')
        : header('Your draft didn’t finish', 'It was stopped before it arrived. Your description is saved.')}
      {generation.state === 'failed' ? <Notice tone="error">{generation.message}</Notice> : null}
      <div className="pv-step-actions">
        <div className="pv-step-actions-row">
          <Button variant="tertiary" size="lg" icon="chevron-left" onClick={() => flow.goTo('describe')}>Edit description</Button>
          <span className="pv-spacer" />
          <Button size="lg" onClick={() => flow.switchPath('manual')}>Fill in by hand</Button>
          {failed
            ? <Button variant="primary" size="lg" icon="refresh" onClick={flow.generate}>Try again</Button>
            : <Button variant="action" size="lg" icon="spark" onClick={flow.generate}>Draft again</Button>}
        </div>
      </div>
    </div>
  );
}

/** Elapsed time ticks visibly; only the change to "longer than usual" is announced. */
function Waiting({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = Math.max(0, now - startedAt);
  const seconds = Math.floor(elapsed / 1000);

  return (
    <div className="pv-generate">
      <Icon name="refresh" size="lg" className="pv-btn-spin" />
      <p className="pv-h2 pv-tabular">
        <span className="pv-sr">Time elapsed </span>
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </p>
      <p className="pv-body" role="status">
        {elapsed < TYPICAL_MS
          ? 'This usually takes under a minute.'
          : `This is taking longer than usual. It’s still working, and stops by itself after ${GENERATION_TIMEOUT_MS / 60_000} minutes.`}
      </p>
      <p className="pv-small">Keep this tab open. Closing or refreshing it loses the draft.</p>
    </div>
  );
}
