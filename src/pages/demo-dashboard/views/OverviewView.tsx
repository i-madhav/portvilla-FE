import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Starburst } from '@pages/dashboard/components/Starburst';
import {
  Icon, Button, Chip, DetailItem, EmptyState, MetricRow, Panel, ProgressRing,
  SectionHead, Skeleton, SpectrumFrame, type MetricSpec,
} from '@shared-components/ui';
import { useMockResource } from '../hooks/useMockResource';
import {
  demoAgents, demoConversations, demoSetupSteps, openGaps, totalsFor,
  type DemoAgent, type DemoSetupStep,
} from '../lib/mockData';
import { formatCompact, formatDuration, formatPercent } from '@app/lib/format';

/**
 * Overview — the reference's composition, one for one: welcome display type,
 * then the single spectrum-framed setup card, then the model rows (here: voice
 * agents) with their outdented name row, frosted body, capability chips and
 * label-over-value metric strip.
 */
export function OverviewView() {
  const navigate = useNavigate();
  const resource = useMockResource(
    () => ({
      agents: demoAgents,
      steps: demoSetupSteps,
      totals: totalsFor(demoConversations),
      gaps: openGaps(demoConversations).length,
    }),
    { latency: 560 },
  );

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const toggleAgent = useCallback(
    (id: string) => setExpandedId((current) => (current === id ? null : id)),
    [],
  );

  const goToStep = useCallback(
    (step: DemoSetupStep) => navigate(`../${step.target}`, { relative: 'path' }),
    [navigate],
  );

  const done = resource.data?.steps.filter((step) => step.done).length ?? 0;
  const total = resource.data?.steps.length ?? 0;

  return (
    <div className="pv-view">
      <header className="pv-block pv-page-head">
        {resource.isLoading ? (
          <>
            <Skeleton height={38} shape="pill" />
            <Skeleton width="64%" height={38} shape="pill" />
            <Skeleton width="42%" height={16} shape="pill" />
          </>
        ) : (
          <>
            <h1 className="pv-display">
              Welcome back, Ilaria. Your agent answered {resource.data!.totals.conversations} people this fortnight.
            </h1>
            <p className="pv-lede">
              {resource.data!.gaps === 0
                ? 'It answered every one of them from your saved facts. Nothing needs you today.'
                : `${resource.data!.gaps} of those questions it could not answer. That is the whole to-do list.`}
            </p>
          </>
        )}
      </header>

      <section className="pv-block" aria-labelledby="pv-setup-title">
        <h2 className="pv-sr" id="pv-setup-title">Setup</h2>
        {resource.isLoading ? <SetupSkeleton /> : (
          <SpectrumFrame>
            <div className="pv-setup" data-ground="ink">
              <Starburst />
              <div className="pv-setup-head">
                <p className="pv-eyebrow">Finish setup</p>
                <p className="pv-setup-progress">
                  <span className="pv-tabular">{done}/{total} done</span>
                  <ProgressRing done={done} total={total} />
                </p>
              </div>

              <ol className="pv-setup-list">
                {resource.data!.steps.map((step, index) => (
                  <li key={step.id}>
                    <button
                      type="button"
                      className="pv-setup-row pv-focusable"
                      data-done={step.done ? 'true' : 'false'}
                      disabled={step.done}
                      onClick={() => goToStep(step)}
                    >
                      <span className="pv-setup-check" aria-hidden="true">
                        <Icon name={step.done ? 'check' : 'spark'} size="sm" />
                      </span>
                      <span className="pv-setup-label">
                        <span className="pv-tabular">{index + 1}. </span>{step.label}
                      </span>
                      <span className="pv-sr">{step.done ? '— done' : '— not done yet'}</span>
                      {step.done ? null : (
                        <Icon name="arrow-right" size="md" className="pv-setup-chevron" />
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </SpectrumFrame>
        )}
      </section>

      <section className="pv-block" aria-labelledby="pv-agents-title">
        <SectionHead
          id="pv-agents-title"
          eyebrow="Voice agents"
          title="Three personas, one profile"
          description="Each persona answers from the same saved facts with a different brief."
          action={<Button iconEnd="arrow-right" onClick={() => navigate('../knowledge', { relative: 'path' })}>Manage knowledge</Button>}
        />

        {resource.isLoading ? (
          <>
            <AgentSkeleton />
            <AgentSkeleton />
          </>
        ) : resource.data!.agents.length === 0 ? (
          <Panel>
            <EmptyState
              icon="mic"
              title="No agents yet"
              reason="An agent needs a persona and a voice before it can take a call."
              action={<Button variant="primary" icon="plus">Create an agent</Button>}
            />
          </Panel>
        ) : (
          resource.data!.agents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              expanded={expandedId === agent.id}
              onToggle={() => toggleAgent(agent.id)}
            />
          ))
        )}
      </section>
    </div>
  );
}

// ─── Agent card ──────────────────────────────────────────────────────────────

function AgentCard({ agent, expanded, onToggle }: {
  agent: DemoAgent;
  expanded: boolean;
  onToggle: () => void;
}) {
  const panelId = `pv-agent-${agent.id}`;
  const hasRun = agent.sessions > 0;

  const metrics = useMemo<MetricSpec[]>(() => [
    {
      label: 'Conversations',
      value: hasRun ? formatCompact(agent.sessions) : '0',
      note: hasRun ? 'All time' : 'Never published',
      muted: !hasRun,
    },
    {
      label: 'Avg. length',
      value: formatDuration(agent.avgDurationSec),
      note: agent.avgDurationSec === null ? 'After a session ends' : 'Completed sessions',
      muted: agent.avgDurationSec === null,
    },
    {
      label: 'Grounded answers',
      value: formatPercent(agent.groundedRate),
      note: agent.groundedRate === null ? 'Not measured yet' : 'Traced to a saved fact',
      tone: agent.groundedRate !== null && agent.groundedRate >= 0.9 ? 'up' : 'flat',
      muted: agent.groundedRate === null,
    },
    {
      label: 'Context',
      value: `${agent.contextTokens / 1000}k`,
      note: 'Tokens per turn',
    },
  ], [agent, hasRun]);

  return (
    <article className="pv-agent">
      {/* Reference signature: the mark and name sit outside and above the card,
          not inside it, which is what gives the list its rhythm. */}
      <div className="pv-agent-head">
        <span className="pv-agent-mark" aria-hidden="true">{agent.glyph}</span>
        <h3 className="pv-agent-name pv-truncate" title={agent.name}>{agent.name}</h3>
        <Chip icon={agent.status === 'live' ? 'mic' : 'file'} tone={agent.status === 'live' ? 'live' : 'muted'}>
          {agent.status === 'live' ? 'Live' : agent.status === 'draft' ? 'Draft' : 'Paused'}
        </Chip>
      </div>

      <Panel padded={false} interactive>
        <div className="pv-agent-body">
          <div className="pv-agent-copy">
            <p className="pv-body">{agent.summary}</p>
            <div className="pv-chips">
              {agent.capabilities.map((capability) => (
                <Chip key={capability} icon="spark">{capability}</Chip>
              ))}
            </div>
            <MetricRow label={`${agent.name} performance`} metrics={metrics} />
          </div>

          <button
            type="button"
            className="pv-agent-expand pv-focusable"
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={expanded ? `Hide ${agent.name} settings` : `Show ${agent.name} settings`}
            onClick={onToggle}
          >
            <Icon name="chevron-down" size="md" />
          </button>
        </div>

        {expanded ? (
          <dl className="pv-agent-detail pv-detail-grid" id={panelId}>
            <DetailItem label="Voice">{agent.voice}</DetailItem>
            <DetailItem label="Model"><span className="pv-mono">{agent.model}</span></DetailItem>
            <DetailItem label="Time to first word">
              {agent.firstWordMs === null ? 'Not measured' : `${agent.firstWordMs} ms`}
            </DetailItem>
            <DetailItem label="Last edited">{agent.updatedAt}</DetailItem>
          </dl>
        ) : null}
      </Panel>
    </article>
  );
}

// ─── Skeletons: shaped like the content they replace, never a spinner ────────

function SetupSkeleton() {
  // The real card is ink, so its skeleton is too — a light placeholder would
  // flash the wrong shape into the layout before the content lands.
  return (
    <div className="pv-spectrum-inner" aria-label="Loading setup" role="status">
      <div className="pv-setup" data-ground="ink">
        <div className="pv-setup-head">
          <Skeleton width={96} height={12} shape="pill" />
          <Skeleton width={64} height={12} shape="pill" />
        </div>
        <div className="pv-setup-list">
          <Skeleton height={28} shape="tile" />
          <Skeleton height={28} shape="tile" />
          <Skeleton height={28} shape="tile" />
        </div>
      </div>
    </div>
  );
}

function AgentSkeleton() {
  return (
    <div className="pv-agent" aria-hidden="true">
      <div className="pv-agent-head">
        <Skeleton width={32} height={32} shape="block" />
        <Skeleton width={180} height={16} shape="pill" />
      </div>
      <Panel padded={false}>
        <div className="pv-agent-body">
          <div className="pv-agent-copy">
            <Skeleton height={14} shape="pill" />
            <Skeleton width="72%" height={14} shape="pill" />
            <div className="pv-chips">
              <Skeleton width={88} height={22} shape="pill" />
              <Skeleton width={104} height={22} shape="pill" />
              <Skeleton width={76} height={22} shape="pill" />
            </div>
            <div className="pv-metrics">
              <Skeleton height={40} shape="block" />
              <Skeleton height={40} shape="block" />
              <Skeleton height={40} shape="block" />
              <Skeleton height={40} shape="block" />
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}
