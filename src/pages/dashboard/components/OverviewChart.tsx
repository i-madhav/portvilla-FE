import type { SessionActivityDto } from '@typings/profileApi';
import { Panel } from '@shared-components/ui';
import { formatDate } from '@app/lib/format';

/** One bar a day with its number on it, so no value hides behind a hover. */
export function OverviewChart({ daily }: { daily: SessionActivityDto['daily'] }) {
  const max = Math.max(1, ...daily.map((day) => day.count));
  const total = daily.reduce((sum, day) => sum + day.count, 0);

  return (
    <Panel as="section" aria-labelledby="pv-overview-chart-title">
      <div className="pv-overview-chart-head">
        <h2 className="pv-h3" id="pv-overview-chart-title">Conversations per day</h2>
        <span className="pv-small pv-tabular">{total} in the last {daily.length} days</span>
      </div>
      <ol className="pv-overview-bars">
        {daily.map((day) => (
          <li key={day.date}>
            <span className="pv-sr">{formatDate(day.date)}: {day.count} {day.count === 1 ? 'conversation' : 'conversations'}</span>
            <span className="pv-overview-plot" aria-hidden="true">
              <span className="pv-overview-count" data-zero={day.count === 0}>{day.count}</span>
              <span className="pv-overview-bar" style={{ height: `${(day.count / max) * 100}%` }} />
            </span>
            <span className="pv-overview-day" aria-hidden="true">{Number(day.date.slice(8, 10))}</span>
          </li>
        ))}
      </ol>
      {daily.length > 0 ? (
        <p className="pv-small pv-overview-range" aria-hidden="true">
          <span>{formatDate(daily[0].date)}</span>
          <span>{formatDate(daily[daily.length - 1].date)}</span>
        </p>
      ) : null}
    </Panel>
  );
}
