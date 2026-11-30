import { TextareaField } from '@shared-components/ui';
import { MAX_DESCRIPTION_LENGTH, MIN_DESCRIPTION_LENGTH } from '@typings/profileApi';

export interface DescriptionFieldProps {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
}

/**
 * The one text box a whole profile is drafted from — onboarding's Describe
 * step and the dashboard's regenerate drawer. The count and the floor are in
 * the hint, so the owner sees what the button is waiting for instead of a 400
 * after pressing it (the API's floor is {@link MIN_DESCRIPTION_LENGTH}).
 */
export function DescriptionField({ id, label = 'Description', value, onChange, autoFocus, disabled }: DescriptionFieldProps) {
  const length = value.trim().length;
  const missing = MIN_DESCRIPTION_LENGTH - length;
  const count = `${length.toLocaleString()} / ${MAX_DESCRIPTION_LENGTH.toLocaleString()}`;

  return (
    <TextareaField
      id={id}
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      rows={12}
      maxLength={MAX_DESCRIPTION_LENGTH}
      autoFocus={autoFocus}
      disabled={disabled}
      hint={missing > 0 ? `${count} · about three sentences at least, ${missing} characters to go` : count}
      placeholder="What it is, who it is for, what it has done and when, the numbers, the people, the links…"
    />
  );
}
