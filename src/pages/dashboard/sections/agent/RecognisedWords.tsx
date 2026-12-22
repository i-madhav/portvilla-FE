import { useRef, useState } from 'react';
import type { CatalogSttModel } from '@typings/profileApi';
import { Chip, IconButton, Notice, SettingRow, SettingsGroup } from '@shared-components/ui';
import { ChipInput, type ChipInputHandle } from '@shared-components/forms/ChipInput';
import { useDashboard } from '../../lib/context';

/** Both limits are the API's. */
const MAX_TERMS = 40;
const MAX_LENGTH = 50;

/** Names and jargon the listening model should get right. */
export function RecognisedWords({ terms, model, editable }: {
  terms: string[];
  /** Undefined when the saved one is no longer offered. */
  model: CatalogSttModel | undefined;
  editable: boolean;
}) {
  const { save, saveWithUndo } = useDashboard();
  const [tooLong, setTooLong] = useState<string[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<ChipInputHandle>(null);
  const edit = (keyterms: string[]) => ({ agentStack: { stt: { keyterms } } });

  const add = (names: string[]) => {
    const fits = names.filter((name) => name.length <= MAX_LENGTH);
    setTooLong(names.filter((name) => name.length > MAX_LENGTH));
    if (fits.length > 0) save(edit([...terms, ...fits]));
  };

  const remove = (index: number) => {
    saveWithUndo(`Removed ${terms[index]}`, edit(terms.filter((_, i) => i !== index)), edit(terms));
  };

  // The button that was pressed goes away, so focus moves to its neighbour.
  const removeAndRefocus = (index: number) => {
    remove(index);
    requestAnimationFrame(() => {
      const buttons = list.current?.querySelectorAll('button');
      const next = buttons?.[Math.min(index, buttons.length - 1)];
      if (next) next.focus();
      else input.current?.focus();
    });
  };

  return (
    <SettingsGroup title="Words to recognise">
      <SettingRow
        label="Extra words"
        description="Product names, acronyms or jargon visitors will say. Your name, the agent’s name and your work titles are already covered."
      >
        {terms.length > 0 ? (
          <div className="pv-chips pv-models-words" ref={list}>
            {terms.map((term, index) => (
              <Chip
                key={term}
                title={term}
                action={editable ? <IconButton label={`Remove ${term}`} name="close" size="sm" onClick={() => removeAndRefocus(index)} /> : undefined}
              >
                {term}
              </Chip>
            ))}
          </div>
        ) : editable ? null : (
          <p className="pv-settings-note">None added.</p>
        )}
        {editable ? (
          <ChipInput
            ref={input}
            label="Add a word or name"
            values={terms}
            max={MAX_TERMS}
            onAdd={add}
            onRemoveLast={() => remove(terms.length - 1)}
          />
        ) : (
          <p className="pv-field-hint">Editing this list needs your own setup.</p>
        )}
        {tooLong.length > 0 ? (
          <Notice tone="error">Not added, over {MAX_LENGTH} characters: {tooLong.join(', ')}</Notice>
        ) : null}
        {model && !model.keyterms ? (
          <Notice>{model.label} does not use a word list. Your words are kept for when you switch.</Notice>
        ) : null}
      </SettingRow>
    </SettingsGroup>
  );
}
