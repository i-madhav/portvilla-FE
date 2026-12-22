import { useRef } from 'react';
import { ROUTES } from '@routes/index';
import type { ProfileVisibility, SessionActivityDto } from '@typings/profileApi';
import { ButtonLink, EmptyState, ErrorState, MetricRow, Panel, Skeleton } from '@shared-components/ui';
import { formatCompact, formatDelta, formatDuration } from '@app/lib/format';
import { OverviewChart } from './OverviewChart';
import { OverviewRecent } from './OverviewRecent';

interface OverviewActivityProps {
  activity: { data: SessionActivityDto | undefined; isError: boolean; refetch: () => unknown };
  visibility: ProfileVisibility;
}

/** What happened. It loads and fails on its own, so the rest of the page works. */
export function OverviewActivity({ activity: { data, isError, refetch }, visibility }: OverviewActivityProps) {
  const region = useRef<HTMLDivElement>(null);
  const retry = () => {
    // The retry button unmounts; keep the keyboard where the result will be.
    region.current?.focus();
    void refetch();
  };

  return (
    <div className="pv-overview-activity pv-focusable" ref={region} tabIndex={-1}>
      {data ? (
        data.totals.conversations === 0 ? (
          <Panel>
            <EmptyState
              icon="messages"
              title="No conversations yet"
              reason={visibility === 'private'
                ? 'Your agent is private, so nobody can reach it. Change who can see it, then share the link.'
                : 'Copy your link above and send it to someone, or put it in your email signature. Conversations show up here.'}
              action={visibility === 'private'
                ? <ButtonLink variant="primary" to={`${ROUTES.AGENT}/access`}>Change visibility</ButtonLink>
                : undefined}
            />
          </Panel>
        ) : (
          <>
            <Totals data={data} />
            <OverviewChart daily={data.daily} />
            <OverviewRecent recent={data.recent} />
          </>
        )
      ) : isError ? (
        <ErrorState
          title="Conversations didn’t load"
          reason="Your profile and link are fine. Only the conversation history failed to load."
          onRetry={retry}
        />
      ) : (
        <div className="pv-stack" role="status" aria-label="Loading conversations">
          <Skeleton height={92} />
          <Skeleton height={200} />
          <Skeleton height={240} />
        </div>
      )}
    </div>
  );
}

function Totals({ data: { totals, last7d } }: { data: SessionActivityDto }) {
  return (
    <Panel>
      <MetricRow
        label="Conversation totals"
        metrics={[
          { label: 'Last 7 days', value: formatCompact(last7d.conversations), note: formatDelta(last7d.deltaVsPrior7d, 'prior 7 days') },
          { label: 'All conversations', value: formatCompact(totals.conversations), note: 'All time' },
          { label: 'Average length', value: formatDuration(totals.avgDurationSec), note: 'Ended conversations' },
          { label: 'Talk time', value: formatDuration(totals.totalDurationSec), note: 'All time' },
        ]}
      />
    </Panel>
  );
}
