import {
  useId, useState,
  type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { cx } from '@app/lib/ui/cx';
import type { Option } from '@app/lib/profile/options';
import { Icon } from './Icon';

// ─────────────────────────────────────────────────────────────────────────────
// Form fields. One chrome (label, hint, error, ids and ARIA wiring) and one
// control class, so a field in onboarding, in a dashboard editor and on the
// login page is the same field. Before this, the label/input pair was written
// out by hand in fifteen files with a `miniLabel` style object in each.
// ─────────────────────────────────────────────────────────────────────────────

export interface FieldChromeProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  /** Adds an "optional" marker after the label. */
  optional?: boolean;
  /** Hide the label visually; it stays as the accessible name. */
  hideLabel?: boolean;
  className?: string;
}

interface FieldProps extends FieldChromeProps {
  id?: string;
  children: (control: { id: string; describedBy: string | undefined; invalid: true | undefined }) => ReactNode;
}

/** The chrome alone — for controls that are not a plain input, select or textarea. */
export function Field({ id, label, hint, error, optional, hideLabel, className, children }: FieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const messageId = error || hint ? `${fieldId}-message` : undefined;

  return (
    <div className={cx('pv-field-chrome', className)}>
      <label className={cx('pv-label', hideLabel && 'pv-sr')} htmlFor={fieldId}>
        {label}
        {optional ? <span className="pv-label-optional">optional</span> : null}
      </label>
      {children({ id: fieldId, describedBy: messageId, invalid: error ? true : undefined })}
      {error ? (
        <p id={messageId} className="pv-field-error" role="alert">{error}</p>
      ) : hint ? (
        <p id={messageId} className="pv-field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

type ControlProps = Omit<FieldChromeProps, 'className'> & { className?: string };

export interface InputFieldProps extends ControlProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {}

export function InputField({ id, label, hint, error, optional, hideLabel, className, type, ...props }: InputFieldProps) {
  const isPassword = type === 'password';
  const [revealed, setRevealed] = useState(false);

  return (
    <Field id={id} label={label} hint={hint} error={error} optional={optional} hideLabel={hideLabel} className={className}>
      {({ id: fieldId, describedBy, invalid }) => {
        const input = (
          <input
            id={fieldId}
            type={isPassword ? (revealed ? 'text' : 'password') : type}
            className="pv-field"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...props}
          />
        );
        if (!isPassword) return input;
        return (
          <div className="pv-field-wrap">
            {input}
            <button
              type="button"
              className="pv-field-affix pv-focusable"
              onClick={() => setRevealed((value) => !value)}
              aria-label={revealed ? 'Hide password' : 'Show password'}
              aria-pressed={revealed}
            >
              {revealed ? 'Hide' : 'Show'}
            </button>
          </div>
        );
      }}
    </Field>
  );
}

export interface TextareaFieldProps extends ControlProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {}

export function TextareaField({ id, label, hint, error, optional, hideLabel, className, rows = 3, ...props }: TextareaFieldProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} optional={optional} hideLabel={hideLabel} className={className}>
      {({ id: fieldId, describedBy, invalid }) => (
        <textarea id={fieldId} className="pv-field" rows={rows} aria-invalid={invalid} aria-describedby={describedBy} {...props} />
      )}
    </Field>
  );
}

export interface SelectFieldProps<T extends string> extends ControlProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'onChange' | 'value'> {
  options: readonly Option<T>[];
  value: T;
  onChange: (next: NoInfer<T>) => void;
}

export function SelectField<T extends string>({
  id, label, hint, error, optional, hideLabel, className, options, value, onChange, ...props
}: SelectFieldProps<T>) {
  return (
    <Field id={id} label={label} hint={hint} error={error} optional={optional} hideLabel={hideLabel} className={className}>
      {({ id: fieldId, describedBy, invalid }) => (
        <span className="pv-select">
          <select
            id={fieldId}
            className="pv-field"
            value={value}
            onChange={(event) => onChange(event.target.value as T)}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <Icon name="chevron-down" size="sm" />
        </span>
      )}
    </Field>
  );
}

export interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'> {
  label: string;
}

/** A native checkbox with its label, sized to the pointer minimum. */
export function CheckboxField({ label, ...props }: CheckboxFieldProps) {
  return (
    <label className="pv-form-check">
      <input type="checkbox" className="pv-focusable" {...props} />
      {label}
    </label>
  );
}

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  label: string;
  className?: string;
}

/** The compact toolbar search: 13px, small radius, magnifier inside the field. */
export function SearchInput({ label, className, ...rest }: SearchInputProps) {
  const id = useId();
  return (
    <div className={cx('pv-search', className)}>
      <label className="pv-sr" htmlFor={id}>{label}</label>
      <Icon name="search" />
      <input id={id} type="search" className="pv-input pv-focusable" {...rest} />
    </div>
  );
}
