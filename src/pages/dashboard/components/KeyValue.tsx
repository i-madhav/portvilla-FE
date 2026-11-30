import type { ReactNode } from 'react';

export function KeyValueList({ children }: { children: ReactNode }) {
  return <dl className="pv-kv">{children}</dl>;
}

/**
 * Label + value row for read-only views.
 *
 * An unset value renders an explicit placeholder rather than disappearing.
 * Hiding empty rows made a section look like it held fewer fields than it
 * does — an owner cannot fill in a field they have never been shown.
 */
export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  const empty = value === null || value === undefined || value === '';
  return (
    <div className="pv-kv-row">
      <dt>{label}</dt>
      <dd data-empty={empty ? 'true' : undefined}>{empty ? 'Not set' : value}</dd>
    </div>
  );
}
