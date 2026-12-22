import { useState } from 'react';
import { InputField, type InputFieldProps } from '@shared-components/ui';
import { normaliseUrl, urlProblem } from '@app/lib/profile/validation';

interface UrlFieldProps extends Omit<InputFieldProps, 'value' | 'onChange' | 'type'> {
  value: string | null;
  onChange: (value: string | null) => void;
}

/**
 * A link. `github.com/me` becomes `https://github.com/me` on leaving the field:
 * people do not type the scheme, and the API refuses a link without one.
 * A malformed link is reported on the field as soon as focus leaves it.
 */
export function UrlField({ value, onChange, error, placeholder = 'https://…', ...props }: UrlFieldProps) {
  const [typing, setTyping] = useState(false);
  return (
    <InputField
      {...props}
      type="url"
      inputMode="url"
      placeholder={placeholder}
      value={value ?? ''}
      error={error ?? (typing ? null : urlProblem(value && normaliseUrl(value)))}
      onChange={(event) => { setTyping(true); onChange(event.target.value || null); }}
      onBlur={() => { setTyping(false); if (value && normaliseUrl(value) !== value) onChange(normaliseUrl(value)); }}
    />
  );
}
