import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Notice, Panel, TextareaField } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { beforeSaving } from '@app/lib/profile/draft';
import { importPayload, overLimit, planImport, type PlanItem } from '@app/lib/profile/import/plan';
import { buildImportPrompt } from '@app/lib/profile/import/prompt';
import { readImport } from '@app/lib/profile/import/read';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { MAX_ENTRIES } from '@app/lib/profile/validation';
import { ROUTES } from '@routes/index';
import { useDirtyReporter } from '../../hooks/useDirtyReporter';
import { useDashboard } from '../../lib/context';
import { ImportReview } from './ImportReview';

/**
 * Filling the knowledge from the owner's own codebase: they run our prompt in
 * the assistant they already use, and paste back what it writes. The code never
 * reaches us, and nothing is saved until they have seen it.
 */
export function ImportSection() {
  const { profile, commit, save, offerUndo } = useDashboard();
  const navigate = useNavigate();
  const { entityType, name } = profile.identity;
  const [pasted, setPasted] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const result = useMemo(() => (pasted.trim() ? readImport(pasted, entityType) : null), [pasted, entityType]);
  const knowledge = result?.ok ? result.knowledge : null;
  const items = useMemo(() => (knowledge ? planImport(profile, knowledge) : []), [knowledge, profile]);
  useDirtyReporter('Fill from your code: what you pasted is not added yet', items.length > 0 && !saving);

  const add = async (chosen: PlanItem[]) => {
    const payload = importPayload(chosen);
    const full = overLimit(payload);
    if (full) {
      setProblem(`${sectionLabel(full, entityType)} can hold ${MAX_ENTRIES}. Untick some and try again.`);
      return;
    }
    const previous = beforeSaving(profile, payload);
    setProblem(null);
    setSaving(true);
    if (!(await commit(payload))) {
      setSaving(false);
      return;
    }
    offerUndo(`Added ${chosen.length} ${chosen.length === 1 ? 'thing' : 'things'} to what your agent knows`, previous, () => save(previous));
    navigate(ROUTES.KNOWLEDGE);
  };

  if (knowledge) {
    return (
      <ImportReview
        items={items}
        leftOut={knowledge.leftOut}
        saving={saving}
        problem={problem}
        onAdd={(chosen) => void add(chosen)}
        onStartAgain={() => { setPasted(''); setProblem(null); }}
      />
    );
  }

  return (
    <div className="pv-import">
      <header className="pv-import-head">
        <h2 className="pv-cover-title">Let your code introduce {entityType === 'individual' ? 'your work' : name || 'your product'}</h2>
        <p className="pv-small">
          Works with Claude Code, Cursor, Copilot or anything else that can read a project. Your code stays with you: we only see what you paste back.
        </p>
      </header>
      <div className="pv-import-steps">
        <PromptStep prompt={buildImportPrompt(entityType, name)} />
        <PasteStep value={pasted} onChange={setPasted} error={result && 'error' in result ? result.error : null} />
      </div>
    </div>
  );
}

function PromptStep({ prompt }: { prompt: string }) {
  const { copied, copy } = useClipboard();
  return (
    <Panel as="section" className="pv-import-step" aria-labelledby="pv-import-prompt">
      <div className="pv-import-step-head">
        <div>
          <h3 className="pv-settings-title" id="pv-import-prompt">1. Run this in your project</h3>
          <p className="pv-settings-note">Open your coding assistant in the project folder and paste this in.</p>
        </div>
        <Button variant="primary" icon={copied ? 'check' : 'copy'} onClick={() => void copy(prompt, 'Copying failed. Copy the prompt from here:')}>
          {copied ? 'Copied' : 'Copy prompt'}
        </Button>
        <span className="pv-sr" role="status">{copied ? 'Prompt copied' : ''}</span>
      </div>
      <pre className="pv-import-prompt pv-focusable" tabIndex={0} aria-label="The prompt">{prompt}</pre>
    </Panel>
  );
}

function PasteStep({ value, onChange, error }: { value: string; onChange: (text: string) => void; error: string | null }) {
  const file = useRef<HTMLInputElement>(null);
  const [unreadable, setUnreadable] = useState(false);

  const open = async (picked: File | undefined) => {
    if (!picked) return;
    try {
      onChange(await picked.text());
      setUnreadable(false);
    } catch {
      setUnreadable(true);
    }
  };

  return (
    <Panel as="section" className="pv-import-step" aria-labelledby="pv-import-paste">
      <div className="pv-import-step-head">
        <div>
          <h3 className="pv-settings-title" id="pv-import-paste">2. Bring back what it wrote</h3>
          <p className="pv-settings-note">It saves a file called portvilla.json. You see everything in it before any of it is saved.</p>
        </div>
        <Button icon="upload" onClick={() => file.current?.click()}>Open the file</Button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json,text/plain"
          className="pv-sr"
          tabIndex={-1}
          aria-label="portvilla.json"
          onChange={(event) => {
            void open(event.target.files?.[0]);
            event.target.value = ''; // so the same file can be picked again once fixed
          }}
        />
      </div>
      <TextareaField
        className="pv-import-paste"
        label="Or paste it here"
        placeholder={'{\n  "identity": { … },\n  "capabilities": [ … ]\n}'}
        spellCheck={false}
        value={value}
        error={error}
        onChange={(event) => onChange(event.target.value)}
      />
      {unreadable ? <Notice tone="error">That file could not be opened. Paste its text instead.</Notice> : null}
    </Panel>
  );
}
