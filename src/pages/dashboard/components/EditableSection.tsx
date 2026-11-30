import { useCallback, useId, useState, type ReactNode } from 'react';
import { Button, Panel } from '@shared-components/ui';
import { useDirtyReporter } from '../hooks/useDirtyReporter';

interface EditableSectionProps {
  title: string;
  description?: string;
  /** Read-only content. */
  view: ReactNode;
  /** Edit form; must call `done()` when finished (save or cancel). */
  edit: (ctx: { done: () => void }) => ReactNode;
}

/**
 * A knowledge card that toggles between a read-only view and an inline edit
 * form. The form owns its field state and closes the card via `done`.
 *
 * Because the form owns its state, this card cannot inspect it to know whether
 * anything changed. Instead it watches for input events bubbling out of the
 * form — an open-but-untouched editor is not treated as unsaved work, so the
 * navigation guard only fires when the user would actually lose something.
 */
export function EditableSection({ title, description, view, edit }: EditableSectionProps) {
  const [editing, setEditing] = useState(false);
  const [touched, setTouched] = useState(false);
  const headingId = useId();

  useDirtyReporter(title, editing && touched);

  const done = useCallback(() => {
    setEditing(false);
    setTouched(false);
  }, []);

  return (
    <Panel as="section" aria-labelledby={headingId}>
      <header className="pv-editor-head">
        <div className="pv-section-head-copy">
          <h3 className="pv-h3" id={headingId}>{title}</h3>
          {description ? <p className="pv-small">{description}</p> : null}
        </div>
        {editing ? null : <Button icon="edit" onClick={() => setEditing(true)}>Edit</Button>}
      </header>

      {editing ? (
        <div onInput={() => setTouched(true)} onChange={() => setTouched(true)}>
          {edit({ done })}
        </div>
      ) : (
        view
      )}
    </Panel>
  );
}
