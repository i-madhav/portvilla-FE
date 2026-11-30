import { useId, useMemo, useState } from 'react';
import type { ProfileDataResponseDto, SessionActivityDto } from '@typings/profileApi';
import { Button, Chip, DetailItem, Icon, MetricRow, Panel, Skeleton, type MetricSpec } from '@shared-components/ui';
import { formatCompact, formatDelta, formatDuration, formatLongDate } from '@app/lib/format';
import { DEPTH_LABELS, TONE_LABELS, VERBOSITY_LABELS, VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { useAgentStackCatalog } from '@api-hooks/profile/useProfileHooks';
import { languageLabel, stackVoiceSummary } from '../lib/agentStack';
import { publicProfileLabel } from '@app/lib/api';
import { MarkImage } from './MarkImage';

interface AgentCardProps {
  profile: ProfileDataResponseDto;
  /** Conversation totals; `undefined` while loading or when the request failed. */
  activity: SessionActivityDto | undefined;
  activityLoading: boolean;
  onConfigure: () => void;
}

/**
 * The single voice agent: mark and name outdented above the card, persona
 * chips, a label-over-value metric strip computed from the activity rows, and
 * an expansion with the settings that shape the next conversation.
 */
export function AgentCard({ profile, activity, activityLoading, onConfigure }: AgentCardProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const persona = profile.agentPersona;
  const stack = profile.agentStack;
  const { data: catalog } = useAgentStackCatalog();
  const isLive = profile.visibility !== 'private';
  const initial = (persona.agentName || '?').charAt(0).toUpperCase();

  const metrics = useMemo<MetricSpec[]>(() => {
    if (!activity) {
      return ['Conversations', 'Last 7 days', 'Avg. length', 'Time with visitors'].map((label) => ({
        label, value: '—', note: 'Unavailable', muted: true,
      }));
    }
    const { totals, last7d } = activity;
    const hasRun = totals.conversations > 0;
    return [
      {
        label: 'Conversations',
        value: hasRun ? formatCompact(totals.conversations) : '0',
        note: hasRun ? 'All time' : 'None held yet',
        muted: !hasRun,
      },
      {
        label: 'Last 7 days',
        value: String(last7d.conversations),
        note: formatDelta(last7d.deltaVsPrior7d, 'prior 7 days'),
        tone: last7d.deltaVsPrior7d > 0 ? 'up' : 'flat',
        muted: last7d.conversations === 0,
      },
      {
        label: 'Avg. length',
        value: formatDuration(totals.avgDurationSec),
        note: totals.avgDurationSec === null ? 'After a session ends' : 'Completed sessions',
        muted: totals.avgDurationSec === null,
      },
      {
        label: 'Time with visitors',
        value: formatDuration(totals.totalDurationSec),
        note: 'Total completed time',
        muted: totals.totalDurationSec === 0,
      },
    ];
  }, [activity]);

  return (
    <article className="pv-agent">
      <div className="pv-agent-head">
        <span className="pv-agent-mark" aria-hidden="true">
          <MarkImage src={profile.identity.primaryImage} fallback={initial} />
        </span>
        <h3 className="pv-agent-name pv-truncate" title={persona.agentName}>{persona.agentName}</h3>
        <Chip icon={isLive ? 'mic' : 'lock'} tone={isLive ? 'live' : 'muted'}>{isLive ? 'Live' : 'Private'}</Chip>
      </div>

      <Panel padded={false} interactive>
        <div className="pv-agent-body">
          <div className="pv-agent-copy">
            <p className="pv-body">
              Answers visitors at {publicProfileLabel(profile.username)} from the facts saved in Knowledge.
              Anything not saved there, it declines to answer rather than invents.
            </p>
            <div className="pv-chips">
              <Chip icon="spark">{TONE_LABELS[persona.tone]} tone</Chip>
              <Chip icon="transcript">{VERBOSITY_LABELS[persona.verbosity]} answers</Chip>
              <Chip icon="layers">{DEPTH_LABELS[persona.technicalDepth]} technical depth</Chip>
              <Chip icon="globe">{catalog ? languageLabel(catalog, stack.language.primary) : stack.language.primary}</Chip>
            </div>
            {activityLoading ? <MetricSkeleton /> : <MetricRow label={`${persona.agentName} performance`} metrics={metrics} />}
          </div>

          <button
            type="button"
            className="pv-agent-expand pv-focusable"
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={expanded ? `Hide ${persona.agentName} settings` : `Show ${persona.agentName} settings`}
            onClick={() => setExpanded((open) => !open)}
          >
            <Icon name="chevron-down" />
          </button>
        </div>

        {expanded ? (
          <div className="pv-agent-detail pv-stack" id={panelId}>
            <dl className="pv-detail-grid">
              <DetailItem label="Voice">{catalog ? stackVoiceSummary(catalog, stack) : stack.preset ?? stack.tts.voice}</DetailItem>
              <DetailItem label="Models">
                <span className="pv-mono">{stack.stt.model}</span> · <span className="pv-mono">{stack.llm.model}</span>
              </DetailItem>
              <DetailItem label="Visibility">
                {VISIBILITY_OPTIONS.find((option) => option.value === profile.visibility)?.label}
              </DetailItem>
              <DetailItem label="Last edited">{formatLongDate(profile.updatedAt)}</DetailItem>
            </dl>
            <div className="pv-form-actions" data-align="start">
              <Button icon="settings" onClick={onConfigure}>Change voice and access</Button>
            </div>
          </div>
        ) : null}
      </Panel>
    </article>
  );
}

function MetricSkeleton() {
  return (
    <div className="pv-metrics" aria-hidden="true">
      {[0, 1, 2, 3].map((index) => (
        <div className="pv-metric" key={index}>
          <Skeleton width={92} height={11} shape="pill" />
          <Skeleton width={72} height={26} shape="block" />
          <Skeleton width={104} height={10} shape="pill" />
        </div>
      ))}
    </div>
  );
}
