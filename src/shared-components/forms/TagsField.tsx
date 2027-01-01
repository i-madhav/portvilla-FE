import { useRef } from 'react';
import { Chip, IconButton } from '@shared-components/ui';
import { ChipInput, type ChipInputHandle } from './ChipInput';

/** The API sets no limit; this only keeps a pasted essay from becoming hundreds of chips. */
const MAX_TAGS = 50;

/** A short list of words: type to add, a cross on each to remove. */
export function TagsField({ label, values, onChange }: { label: string; values: string[]; onChange: (next: string[]) => void }) {
  const input = useRef<ChipInputHandle>(null);
  return (
    <div className="pv-field-chrome">
      <ChipInput ref={input} label={label} values={values} max={MAX_TAGS} onAdd={(added) => onChange([...values, ...added])} />
      {values.length > 0 ? (
        <ul className="pv-chips" aria-label={label}>
          {values.map((value, index) => (
            <li key={`${index}-${value}`}>
              <Chip
                action={(
                  <IconButton
                    label={`Remove ${value}`}
                    name="close"
                    size="sm"
                    onClick={() => { onChange(values.filter((_, position) => position !== index)); input.current?.focus(); }}
                  />
                )}
              >
                {value}
              </Chip>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
