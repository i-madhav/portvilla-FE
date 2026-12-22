import { TextareaField } from '@shared-components/ui';
import { MAX_DESCRIPTION_LENGTH, MIN_DESCRIPTION_LENGTH } from '@typings/profileApi';

export interface DescriptionFieldProps {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
  error?: string | null;
}

/** The count only matters once the limit is close. */
const NEAR_LIMIT = MAX_DESCRIPTION_LENGTH * 0.9;

function progress(length: number): string {
  if (length === 0) return 'About three sentences is enough to start. Rough notes are fine.';
  const missing = MIN_DESCRIPTION_LENGTH - length;
  if (missing > 0) return `Not enough yet: about ${missing} more characters.`;
  if (length < NEAR_LIMIT) return 'Enough to draft from. More detail gives a fuller draft.';
  return `Enough to draft from. ${length.toLocaleString()} of ${MAX_DESCRIPTION_LENGTH.toLocaleString()} characters used.`;
}

/**
 * The one text box a whole profile is drafted from — onboarding's Describe
 * step and the dashboard's regenerate drawer. No `maxLength`: it would cut a
 * long paste without a word, so going over is said instead.
 */
export function DescriptionField({ id, label = 'Description', value, onChange, autoFocus, disabled, error }: DescriptionFieldProps) {
  const length = value.trim().length;
  const over = length - MAX_DESCRIPTION_LENGTH;

  return (
    <TextareaField
      id={id}
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      rows={8}
      autoFocus={autoFocus}
      disabled={disabled}
      hint={progress(length)}
      error={over > 0
        ? `${over.toLocaleString()} characters over the ${MAX_DESCRIPTION_LENGTH.toLocaleString()} limit. Shorten it to continue.`
        : error}
      placeholder="What it is, who it is for, what it has done and when, the numbers, the people, the links…"
    />
  );
}
