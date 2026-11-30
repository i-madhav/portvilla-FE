import { useEffect, useRef, useState } from 'react';
import { Button, Icon, Notice } from '@shared-components/ui';
import { useGenerateProfile } from '@api-hooks/profile/useProfileHooks';
import type { ProfileDraftResponseDto } from '@typings/profileApi';
import { generationErrorMessage } from '@app/lib/profile/draft';
import { StepHeader } from '../components/StepHeader';

interface GenerateStepProps {
  description: string;
  onGenerated: (result: ProfileDraftResponseDto) => void;
  /** Give up on drafting and fill the profile in step by step. */
  onManual: () => void;
}

/**
 * Drafting (plan §10): one honest waiting state and no fake progress — the
 * request either returns a draft or fails, and there is nothing in between
 * to report. On failure: try again, or continue by hand.
 *
 * It starts on mount, so a refresh during the wait simply drafts again from
 * the saved description. `started` keeps React's development double-mount
 * from paying for two generations.
 *
 * The outcome is read from the promise, not from the mutation's state or
 * `mutate` callbacks: the development double-mount detaches the mutation's
 * observer from a request fired during mount, and both would go quiet. `alive`
 * drops a result that lands after the owner has left the step.
 */
export function GenerateStep({ description, onGenerated, onManual }: GenerateStepProps) {
  const generate = useGenerateProfile();
  const [error, setError] = useState<unknown>(null);
  const started = useRef(false);
  const alive = useRef(true);

  const run = () => {
    setError(null);
    generate
      .mutateAsync({ description: description.trim() })
      .then((result) => { if (alive.current) onGenerated(result); })
      .catch((failure: unknown) => { if (alive.current) setError(failure); });
  };

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run();
    // Once per mount by design; `run` is a fresh closure every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <div className="pv-step-form">
        <StepHeader title="Couldn’t draft your deck" subtitle="Your profile and your description are saved, so nothing is lost." />
        <Notice tone="error">{generationErrorMessage(error)}</Notice>
        <div className="pv-step-actions">
          <div className="pv-step-actions-row">
            <Button variant="primary" size="lg" icon="refresh" onClick={run}>Try again</Button>
            <Button size="lg" onClick={onManual}>Continue by hand</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pv-step-form">
      <StepHeader title="Drafting your deck" subtitle="Usually under a minute. You can leave this tab open and come back." />
      <div className="pv-generate" role="status" aria-live="polite">
        <Icon name="refresh" size="lg" className="pv-btn-spin" />
        <p className="pv-h3">Reading your description…</p>
        <ul className="pv-generate-steps">
          <li className="pv-small">It lists the facts you wrote: names, dates, numbers, quotes and links.</li>
          <li className="pv-small">Each section is drafted from those facts alone, all at once.</li>
          <li className="pv-small">Every link, quote, number and date is checked against your words; anything that fails is left out.</li>
        </ul>
      </div>
    </div>
  );
}
