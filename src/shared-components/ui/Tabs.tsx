import { useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  label: string;
  options: readonly TabOption<T>[];
  value: T;
  /* See `Segmented` — the handler must not participate in inference. */
  onChange: (next: NoInfer<T>) => void;
  /** The selected tab's panel. Owned here so the tab/panel id pair is always
   *  consistent and never collides with another Tabs elsewhere in the app. */
  children: ReactNode;
}

export function Tabs<T extends string>({ label, options, value, onChange, children }: TabsProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();

  // Roving arrow-key movement is required of a real tablist; without it the
  // pattern's ARIA promises something the keyboard does not deliver.
  const onKeyDown = (event: ReactKeyboardEvent, index: number) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <>
      <div className="pv-tabs" role="tablist" aria-label={label}>
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(node) => { refs.current[index] = node; }}
            type="button"
            role="tab"
            id={`${base}-${option.value}`}
            aria-selected={value === option.value}
            aria-controls={`${base}-panel`}
            tabIndex={value === option.value ? 0 : -1}
            className="pv-tab pv-focusable"
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {option.label}
            {option.count === undefined ? null : <span className="pv-count pv-tabular">{option.count}</span>}
          </button>
        ))}
      </div>

      <div id={`${base}-panel`} className="pv-tabpanel" role="tabpanel" aria-labelledby={`${base}-${value}`} tabIndex={-1}>
        {children}
      </div>
    </>
  );
}
