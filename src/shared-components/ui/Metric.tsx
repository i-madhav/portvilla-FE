export interface MetricSpec {
  label: string;
  value: string;
  /** Rendered under the value; `tone: 'up'` tints it with the accent. */
  note?: string;
  tone?: 'up' | 'flat';
  /** Dim the value when it stands for "nothing yet" rather than a real zero. */
  muted?: boolean;
}

/** Label over value, last column right-aligned, tabular figures so columns of
 *  numbers line up under each other. */
export function MetricRow({ metrics, label }: { metrics: MetricSpec[]; label: string }) {
  return (
    <dl className="pv-metrics" aria-label={label}>
      {metrics.map((metric) => (
        <div className="pv-metric" key={metric.label}>
          <dt className="pv-metric-label">{metric.label}</dt>
          <dd className="pv-metric-value" data-muted={metric.muted ? 'true' : 'false'}>{metric.value}</dd>
          {metric.note ? <dd className="pv-metric-note" data-tone={metric.tone ?? 'flat'}>{metric.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/** Drawn in a fixed 24-unit viewBox and sized by CSS (`--pv-ring`), so the
 *  numbers below are SVG geometry rather than design values. */
export function ProgressRing({ done, total }: { done: number; total: number }) {
  const RADIUS = 10.25;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const ratio = total === 0 ? 0 : done / total;
  return (
    <svg className="pv-ring" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.25" />
      <circle
        cx="12" cy="12" r={RADIUS}
        fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
        strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`}
        transform="rotate(-90 12 12)"
      />
    </svg>
  );
}

/** A thin horizontal bar; the fill is a transform so it animates cheaply. */
export function Meter({ value, label }: { value: number; label: string }) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div
      className="pv-bar"
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ transform: `scaleX(${clamped})` }} />
    </div>
  );
}
