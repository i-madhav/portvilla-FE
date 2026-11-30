import { useState } from 'react';
import { Button, Drawer, Notice } from '@shared-components/ui';
import { DescriptionField } from '@shared-components/forms/DescriptionField';
import { isDescriptionReady } from '@app/lib/profile/draft';

interface RegenerateDrawerProps {
  onClose: () => void;
  /** The saved description, or the one the last draft came from. */
  initialDescription: string;
  generating: boolean;
  error: string | null;
  onGenerate: (description: string) => void;
}

/**
 * *Regenerate from your description* (plan §9): the saved brief, editable,
 * and one button that drafts every section again. It writes nothing — the
 * draft opens for review on the Displays tab, and only the sections the owner
 * accepts are saved, together with this text.
 *
 * Mounted only while open, so it always starts from the latest saved brief.
 */
export function RegenerateDrawer({ onClose, initialDescription, generating, error, onGenerate }: RegenerateDrawerProps) {
  const [description, setDescription] = useState(initialDescription);
  const ready = isDescriptionReady(description);

  return (
    <Drawer
      open
      onClose={onClose}
      title="Draft from your description"
      subtitle="Every section is drafted again. Nothing changes until you accept."
      footer={
        <>
          <Button variant="primary" icon="spark" loading={generating} disabled={!ready} onClick={() => onGenerate(description)}>
            Draft my deck
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </>
      }
    >
      <DescriptionField id="pv-regenerate-description" value={description} onChange={setDescription} autoFocus disabled={generating} />
      {generating ? <Notice>Drafting your deck — usually under a minute.</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <p className="pv-small">
        Your description is kept privately on your profile and sent to an AI model to draft the sections. Visitors never see it.
      </p>
    </Drawer>
  );
}
