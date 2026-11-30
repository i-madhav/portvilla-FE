import type { Option } from '@app/lib/profile/options';

/** One choice in a segmented control — the same shape a select option has. */
export type SegmentOption<T extends string> = Option<T>;

export interface SegmentedProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T;
  /* `NoInfer` keeps the handler out of inference: a `useState` setter's
     parameter is `T | ((prev: T) => T)`, which would otherwise widen `T` to
     its `string` constraint and lose the union at every call site. */
  onChange: (next: NoInfer<T>) => void;
}

/** Pressed-button group rather than a radiogroup: each option is independently
 *  reachable by Tab, which is what a filter bar is expected to do. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="pv-segment" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="pv-focusable"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
