import type { ReactNode } from 'react';

/** One labelled value in a `<dl class="pv-detail-grid">`. */
export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="pv-detail-item">
      <dt className="pv-eyebrow">{label}</dt>
      <dd className="pv-detail-value">{children}</dd>
    </div>
  );
}
