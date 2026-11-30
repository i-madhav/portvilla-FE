import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Chip, IconButton } from '@shared-components/ui';

interface ChipInputProps {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  /** Offered as one-tap additions; already-chosen values are filtered out. */
  suggestions?: string[];
  maxLength?: number;
  ariaLabel: string;
}

/**
 * Tag-style entry: type, press Enter (or comma), get a chip.
 *
 * Skills used to be a repeating form of name + category + level, so eight skills
 * cost twenty-four fields — the single most tedious stretch of onboarding, for
 * data that is mostly one word per row.
 */
export function ChipInput({
  values,
  onChange,
  placeholder,
  suggestions = [],
  maxLength = 40,
  ariaLabel,
}: ChipInputProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const add = useCallback(
    (raw: string) => {
      const value = raw.trim().replace(/,$/, '').trim();
      if (!value) return;
      // Case-insensitive dedupe: "React" and "react" are the same skill.
      const exists = values.some((existing) => existing.toLowerCase() === value.toLowerCase());
      if (!exists) onChange([...values, value.slice(0, maxLength)]);
      setDraft('');
    },
    [values, onChange, maxLength],
  );

  const removeAt = useCallback(
    (index: number) => onChange(values.filter((_, current) => current !== index)),
    [values, onChange],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter' || event.key === ',') {
        // Enter would otherwise submit the surrounding form with an unadded chip
        // still sitting in the field — the user's last entry would vanish.
        event.preventDefault();
        add(draft);
        return;
      }
      if (event.key === 'Backspace' && draft === '' && values.length > 0) {
        removeAt(values.length - 1);
      }
    },
    [draft, add, values.length, removeAt],
  );

  const open = suggestions.filter(
    (suggestion) => !values.some((value) => value.toLowerCase() === suggestion.toLowerCase()),
  );

  return (
    <div>
      <div className="pv-chipinput" onClick={() => inputRef.current?.focus()}>
        {values.map((value, index) => (
          <Chip
            key={`${value}-${index}`}
            tone="accent"
            action={
              <IconButton
                label={`Remove ${value}`}
                name="close"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation();
                  removeAt(index);
                }}
              />
            }
          >
            {value}
          </Chip>
        ))}

        <input
          ref={inputRef}
          type="text"
          aria-label={ariaLabel}
          value={draft}
          maxLength={maxLength}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          // Without this, clicking Continue with text still in the field would
          // discard it — the classic "my last tag disappeared" bug.
          onBlur={() => add(draft)}
          placeholder={values.length === 0 ? placeholder : ''}
        />
      </div>

      {open.length > 0 ? (
        <div className="pv-suggest">
          {open.slice(0, 10).map((suggestion) => (
            <Button key={suggestion} icon="plus" onClick={() => add(suggestion)}>{suggestion}</Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
