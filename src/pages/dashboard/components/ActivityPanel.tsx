import type { ReactNode } from 'react';
import type { SessionActivityDto } from '@typings/profileApi';
import { EmptyState, ErrorState, Icon, Panel, SectionHead, Skeleton } from '@shared-components/ui';
import { formatDateTime, formatDuration, formatLongDate, formatWeekdayInitial } from '@app/lib/format';

/** The query shape the panel depends on — what react-query returns, without importing it. */
export interface ActivityResource {
  data: SessionActivityDto | undefined;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => void;
}

interface ActivityPanelProps {
  activity: ActivityResource;
  /** The one action offered when there is nothing to show yet. */
  emptyAction: ReactNode;
}

/**
 * Conversations day by day, plus the latest sessions. Counts only real
 * conversations — the API excludes token mints — so the chart never inflates.
 * A failure here is scoped: the rest of the Overview keeps working.
 */
export function ActivityPanel({ activity, emptyAction }: ActivityPanelProps) {
  return (
    <section className="pv-block" aria-labelledby="pv-activity-title">
      <SectionHead
        id="pv-activity-title"
        eyebrow="Activity"
        title="Conversations, day by day"
        description="Verified sessions that reached your live agent in the last 14 days."
      />

      {activity.isLoading ? (
        <Panel aria-busy="true"><ChartSkeleton /></Panel>
      ) : activity.isError || !activity.data ? (
        <ErrorState
          title="Activity did not load"
          reason="Your knowledge is safe — only the conversation log failed to fetch. Everything else on this page is current."
          onRetry={activity.refetch}
          retrying={activity.isFetching}
        />
      ) : activity.data.totals.conversations === 0 ? (
        <Panel>
          <EmptyState
            icon="messages"
            title="No conversations yet"
            reason="Share your visitor link. The first real conversation will appear here the moment it happens."
            action={emptyAction}
          />
        </Panel>
      ) : (
        <Panel>
          <div className="pv-activity-grid">
            <Chart daily={activity.data.daily} />
            <Recent recent={activity.data.recent} />
          </div>
        </Panel>
      )}
    </section>
  );
}

function Chart({ daily }: { daily: SessionActivityDto['daily'] }) {
  const max = Math.max(1, ...daily.map((day) => day.count));
  const total = daily.reduce((sum, day) => sum + day.count, 0);

  return (
    <div className="pv-chart">
      <div className="pv-section-head-copy">
        <h3 className="pv-h3">Conversation trend</h3>
        <p className="pv-small"><span className="pv-tabular">{total}</span> in this 14-day window</p>
      </div>
      <div
        className="pv-chart-bars"
        role="img"
        aria-label={`Daily conversations: ${daily.map((day) => `${formatLongDate(day.date)} ${day.count}`).join(', ')}`}
      >
        {daily.map((day) => (
          <div className="pv-chart-col" key={day.date} title={`${formatLongDate(day.date)}: ${day.count}`}>
            {/* The bar's height is the one genuinely dynamic value here. */}
            <span
              className="pv-chart-bar"
              data-empty={day.count === 0 ? 'true' : 'false'}
              style={{ height: `${day.count === 0 ? 2 : Math.max(8, Math.round((day.count / max) * 100))}%` }}
            />
          </div>
        ))}
      </div>
      <div className="pv-chart-axis" aria-hidden="true">
        {daily.map((day) => <span key={day.date}>{formatWeekdayInitial(day.date)}</span>)}
      </div>
    </div>
  );
}

function Recent({ recent }: { recent: SessionActivityDto['recent'] }) {
  return (
    <div className="pv-stack-tight">
      <div className="pv-section-head-copy">
        <h3 className="pv-h3">Recent conversations</h3>
        <p className="pv-small">Latest verified sessions</p>
      </div>
      {recent.length === 0 ? (
        <p className="pv-small">No sessions in this window.</p>
      ) : (
        <ol className="pv-session-list">
          {recent.slice(0, 5).map((session) => {
            const live = session.status === 'active';
            return (
              <li className="pv-session-row" key={session.id}>
                <span className="pv-state-icon" data-size="sm" data-tone={live ? 'accent' : undefined} aria-hidden="true">
                  <Icon name={live ? 'mic' : 'check'} size="sm" />
                </span>
                <span className="pv-session-copy">
                  <span className="pv-h3 pv-truncate">{live ? 'Live conversation' : 'Conversation'}</span>
                  <span className="pv-small pv-truncate">
                    {formatDateTime(session.startedAt)} · {session.type === 'guest' ? 'Visitor' : 'Signed-in user'}
                  </span>
                </span>
                <span className="pv-small pv-mono pv-tabular">
                  {session.durationSec === null ? 'Live' : formatDuration(session.durationSec)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="pv-activity-grid" aria-label="Loading activity" role="status">
      <div className="pv-chart">
        <Skeleton width={160} height={14} shape="pill" />
        <div className="pv-chart-bars">
          {[40, 70, 55, 90, 30, 65, 80, 45, 60, 35, 75, 50, 85, 40].map((height, index) => (
            <div className="pv-chart-col" key={index}>
              <Skeleton height={height} shape="block" />
            </div>
          ))}
        </div>
      </div>
      <div className="pv-stack-tight">
        <Skeleton width={180} height={14} shape="pill" />
        <Skeleton height={44} shape="tile" />
        <Skeleton height={44} shape="tile" />
        <Skeleton height={44} shape="tile" />
      </div>
    </div>
  );
}
