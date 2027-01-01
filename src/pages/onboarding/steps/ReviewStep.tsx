import { useState } from 'react';
import { Button, Modal, Skeleton } from '@shared-components/ui';
import type { GeneratedSection } from '@typings/profileApi';
import { useOwnProfileQuery } from '@api-hooks/profile/useProfileHooks';
import { DraftReview } from '@pages/public-profile/slides/deck/DraftReview';
import type { StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';

/**
 * The drafted profile, before any of it is saved: keep sections, save them and
 * fix the rest in the editor, or go again. Not a `StepForm`: Enter on a
 * checkbox must never end setup.
 */
export function ReviewStep({ flow }: StepProps) {
  // The page has already loaded it (and handles failing to), so this reads the cache.
  const profile = useOwnProfileQuery();
  const [saving, setSaving] = useState<'done' | 'edit' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const result = flow.data.generated;

  const accept = async (sections: GeneratedSection[], then: 'done' | 'edit') => {
    setSaving(then);
    await flow.acceptDraft(sections, then);
    setSaving(null);
  };

  if (!result) return null; // the flow is already redirecting

  return (
    <div className="pv-step-form">
      <StepHeader
        title="Check your draft"
        subtitle="Nothing from this draft is saved or public yet. Keep the sections that are right. You can change everything later."
      />

      {profile.data ? (
        <DraftReview
          result={result}
          profile={profile.data}
          accepting={saving === 'done'}
          onAccept={(sections) => void accept(sections, 'done')}
          fixByHand={{ saving: saving === 'edit', onFix: (sections) => void accept(sections, 'edit') }}
          secondaryActions={
            <>
              <Button variant="tertiary" size="lg" icon="chevron-left" onClick={() => flow.goTo('describe')} disabled={saving !== null}>
                Change the description
              </Button>
              <Button variant="tertiary" size="lg" icon="refresh" onClick={() => setConfirming(true)} disabled={saving !== null}>
                Draft again
              </Button>
            </>
          }
        />
      ) : (
        <Skeleton height={320} shape="tile" />
      )}

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        role="alertdialog"
        title="Draft again?"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setConfirming(false)}>Keep this draft</Button>
            <Button variant="action" icon="refresh" onClick={flow.generate}>Draft again</Button>
          </>
        }
      >
        <p className="pv-body">A new draft is written from your description and replaces this one. This one can’t be brought back.</p>
      </Modal>
    </div>
  );
}
