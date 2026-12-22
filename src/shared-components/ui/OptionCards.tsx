import { useId, type ReactNode } from 'react';
import type { Option } from '@app/lib/profile/options';

export interface OptionCard<T extends string> extends Option<T> {
  /** What choosing it does. */
  description: string;
  /** Smaller facts under the description. */
  note?: ReactNode;
}

/**
 * One choice of a few, each with what it does in plain view, so the owner
 * compares instead of clicking through. For choices that need no explaining,
 * use `Segmented`.
 */
export function OptionCards<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly OptionCard<T>[];
  value: T;
  onChange: (next: NoInfer<T>) => void;
}) {
  const name = useId();
  return (
    <div className="pv-options" data-layout="cards" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value} className="pv-option" data-selected={option.value === value}>
          <input type="radio" name={name} checked={option.value === value} onChange={() => onChange(option.value)} />
          <span className="pv-option-copy">
            <span className="pv-setting-label">{option.label}</span>
            <span className="pv-settings-note">{option.description}</span>
            {option.note ? <span className="pv-field-hint">{option.note}</span> : null}
          </span>
        </label>
      ))}
    </div>
  );
}
