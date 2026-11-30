import { Icon } from './Icon';

export interface CheckboxProps {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
}

/** A 20px box inside a 32px button: the pointer target clears the desktop
 *  minimum without the box growing. For table selection; forms use `CheckboxField`. */
export function Checkbox({ label, checked, indeterminate = false, onChange }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      className="pv-check pv-focusable"
      onClick={onChange}
    >
      <span className="pv-check-box" aria-hidden="true">
        <Icon name={indeterminate ? 'minus' : 'check'} size="sm" />
      </span>
    </button>
  );
}
