import { useEffect, useState } from 'react';
import { Button, Drawer, Notice } from '@shared-components/ui';
import { DescriptionField } from '@shared-components/forms/DescriptionField';
import { isDescriptionReady } from '@app/lib/profile/draft';
import { MIN_DESCRIPTION_LENGTH } from '@typings/profileApi';

interface RegenerateDrawerProps {
  description: string;
  onDescriptionChange: (description: string) => void;
  /** When the running draft was asked for; `null` while none is running. */
  startedAt: number | null;
  error: string | null;
  onGenerate: () => void;
  onCancel: () => void;
  onClose: () => void;
}

/** Time since `since`, ticking: the request reports nothing until it ends. */
export function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return <span className="pv-tabular">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>;
}

/**
 * The description, editable, and the button that drafts from it. It holds
 * neither the text nor the request, so closing it loses nothing: drafting
 * carries on until it is cancelled or the page is left.
 */
export function RegenerateDrawer({
  description, onDescriptionChange, startedAt, error, onGenerate, onCancel, onClose,
}: RegenerateDrawerProps) {
  const [asked, setAsked] = useState(false);
  const drafting = startedAt !== null;

  const submit = () => {
    if (isDescriptionReady(description)) onGenerate();
    else setAsked(true);
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Draft from your description"
      subtitle="Every section is drafted again. Nothing changes until you accept."
      footer={
        <>
          {/* One button in one place, so focus stays put as it changes. The
              second click of a double-click must not cancel a paid request. */}
          {drafting ? (
            <Button onClick={(event) => { if (event.detail < 2) onCancel(); }}>Cancel drafting</Button>
          ) : (
            <Button variant="action" icon="spark" onClick={submit}>{error ? 'Try again' : 'Draft every section'}</Button>
          )}
          <Button variant="tertiary" onClick={onClose}>Close</Button>
        </>
      }
    >
      <DescriptionField
        id="pv-regenerate-description"
        value={description}
        onChange={onDescriptionChange}
        disabled={drafting}
        error={asked && !isDescriptionReady(description)
          ? `Write at least ${MIN_DESCRIPTION_LENGTH} characters before drafting.`
          : null}
      />
      {drafting ? (
        <>
          <Notice>Drafting your sections. This usually takes under a minute.</Notice>
          <p className="pv-small">
            Time so far <Elapsed since={startedAt} />. You can close this panel and drafting carries on. Leaving this page stops it.
          </p>
        </>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <p className="pv-small">
        Your description is sent to an AI model to draft the sections. It is saved privately on your profile when you accept; visitors never see it.
      </p>
    </Drawer>
  );
}
