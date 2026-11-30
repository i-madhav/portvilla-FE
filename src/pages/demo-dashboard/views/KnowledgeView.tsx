import { useCallback, useMemo, useState } from 'react';

import {
  Icon, type IconName, Button, Chip, EmptyState, ErrorState, Meter, Panel, SearchInput,
  SectionHead, Skeleton, Tabs, type TabOption,
} from '@shared-components/ui';
import { useToast } from '@app/providers/toast';
import { useMockResource } from '../hooks/useMockResource';
import {
  demoConversations, demoSources, openGaps,
  type DemoSource, type SourceKind, type SourceState,
} from '../lib/mockData';
import { formatDate, formatPercent } from '@app/lib/format';

type KindFilter = 'all' | SourceKind;

const KIND_ICON: Record<SourceKind, IconName> = {
  document: 'file',
  link: 'link',
  transcript: 'transcript',
};

const KIND_LABEL: Record<SourceKind, string> = {
  document: 'Document',
  link: 'Link',
  transcript: 'Transcript',
};

/**
 * Knowledge — what the agent can actually cite.
 *
 * This view carries both unhappy paths that matter for review: the gap log is
 * fetched through a resource that fails its first attempt and recovers on
 * retry, and one source is in a failed index state with its own re-index
 * action. Neither needs a debug control on screen to reach.
 */
export function KnowledgeView() {
  const [kind, setKind] = useState<KindFilter>('all');
  const [query, setQuery] = useState('');
  const [reindexed, setReindexed] = useState<string[]>([]);
  const { showToast } = useToast();
  const notify = useCallback((title: string) => showToast({ type: 'success', title, message: '' }), [showToast]);

  const sources = useMockResource(() => demoSources, { latency: 520 });

  // Deliberately fails once: the failure and the recovery are both part of the
  // design being signed off, so they must be reachable without faking data.
  const gaps = useMockResource(() => openGaps(demoConversations), { latency: 700, failFirst: true });

  const reindex = useCallback((id: string, title: string) => {
    setReindexed((current) => [...current, id]);
    notify(`Re-indexing “${title}”`);
  }, [notify]);

  const rows = useMemo(() => (sources.data ?? []).map((source) => (
    reindexed.includes(source.id) ? { ...source, state: 'indexing' as SourceState } : source
  )), [sources.data, reindexed]);

  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      row.title.toLowerCase().includes(needle) || row.origin.toLowerCase().includes(needle));
  }, [rows, query]);

  const filtered = useMemo(
    () => (kind === 'all' ? searched : searched.filter((row) => row.kind === kind)),
    [searched, kind],
  );

  const tabs = useMemo<TabOption<KindFilter>[]>(() => [
    { value: 'all', label: 'All', count: searched.length },
    { value: 'document', label: 'Documents', count: searched.filter((r) => r.kind === 'document').length },
    { value: 'link', label: 'Links', count: searched.filter((r) => r.kind === 'link').length },
    { value: 'transcript', label: 'Transcripts', count: searched.filter((r) => r.kind === 'transcript').length },
  ], [searched]);

  const totalFacts = rows.reduce((sum, row) => sum + row.facts, 0);

  return (
    <div className="pv-view">
      <header className="pv-block pv-page-head">
        <p className="pv-eyebrow">Knowledge</p>
        <h1 className="pv-display">
          {sources.isLoading ? 'What your agent can cite.' : `${totalFacts} facts your agent can cite.`}
        </h1>
        <p className="pv-lede">
          Anything not saved here, the agent will decline to answer rather than invent.
        </p>
      </header>

      <section className="pv-block" aria-labelledby="pv-gaps-title">
        <SectionHead
          id="pv-gaps-title"
          eyebrow="Needs you"
          title="Questions it could not answer"
          description="Each one is a visitor who left without a real answer."
        />

        {gaps.isLoading ? (
          <Panel><Skeleton height={14} shape="pill" /></Panel>
        ) : gaps.isError ? (
          <ErrorState
            title="The gap log did not load"
            reason="Your knowledge is safe — only this list failed to fetch. Everything else on the page is current."
            onRetry={gaps.refetch}
            retrying={gaps.isFetching}
          />
        ) : gaps.data!.length === 0 ? (
          <Panel>
            <EmptyState
              icon="check"
              title="No open gaps"
              reason="Every question in this window was answered from a saved fact."
            />
          </Panel>
        ) : (
          <Panel padded={false}>
            <ul className="dx-gap-list">
              {gaps.data!.map((gap) => (
                <li key={gap.id} className="dx-gap-row">
                  <span className="pv-state-icon dx-gap-icon" aria-hidden="true"><Icon name="alert" size="md" /></span>
                  <span className="dx-gap-copy">
                    <span className="pv-h3">{gap.gap}</span>
                    <span className="pv-small">Asked {formatDate(gap.startedAt)}</span>
                  </span>
                  <Button icon="plus" onClick={() => notify(`Draft answer started for “${gap.gap}”`)}>
                    Answer it
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </section>

      <section className="pv-block" aria-labelledby="pv-sources-title">
        <SectionHead
          id="pv-sources-title"
          title="Sources"
          description="Every fact the agent cites traces back to one of these."
          action={<Button variant="primary" icon="plus" onClick={() => notify('Upload picker would open here')}>Add a source</Button>}
        />

        <div className="pv-toolbar">
          <div className="pv-toolbar-grow">
            <SearchInput
              label="Search sources by title or origin"
              placeholder="Search sources…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>

        <Tabs label="Filter by source type" options={tabs} value={kind} onChange={setKind}>
          {sources.isLoading ? (
            <div className="dx-source-grid">
              <SourceSkeleton /><SourceSkeleton /><SourceSkeleton />
            </div>
          ) : filtered.length === 0 ? (
            <Panel>
              <EmptyState
                icon="search"
                title="No sources match"
                reason={
                  query.trim()
                    ? `Nothing here mentions “${query.trim()}”. Try a shorter phrase, or add the source yourself.`
                    : 'This category is empty. Add a source and the agent can start citing it.'
                }
                action={
                  query.trim()
                    ? <Button icon="close" onClick={() => setQuery('')}>Clear search</Button>
                    : <Button variant="primary" icon="plus">Add a source</Button>
                }
              />
            </Panel>
          ) : (
            <ul className="dx-source-grid">
              {filtered.map((source) => (
                <li key={source.id}>
                  <SourceCard source={source} onReindex={() => reindex(source.id, source.title)} />
                </li>
              ))}
            </ul>
          )}
        </Tabs>
      </section>
    </div>
  );
}

// ─── Source card ─────────────────────────────────────────────────────────────

function SourceCard({ source, onReindex }: { source: DemoSource; onReindex: () => void }) {
  return (
    <Panel className="dx-source" interactive padded={false}>
      <div className="dx-source-top">
        <span className="pv-state-icon dx-source-icon" aria-hidden="true">
          <Icon name={KIND_ICON[source.kind]} size="md" />
        </span>
        <span className="dx-source-copy">
          {/* The longest title in the data set lands here on purpose: it
              truncates to one line and keeps its full text in the tooltip. */}
          <span className="pv-h3 pv-truncate" title={source.title}>{source.title}</span>
          <span className="pv-small pv-truncate">{source.origin}</span>
        </span>
      </div>

      <div className="pv-chips">
        <Chip icon={KIND_ICON[source.kind]} tone="muted">{KIND_LABEL[source.kind]}</Chip>
        <StateChip state={source.state} />
      </div>

      {source.state === 'failed' ? (
        <div className="dx-source-failed">
          <p className="pv-small">Indexing stopped partway. No facts from this source are available.</p>
          <Button icon="refresh" onClick={onReindex}>Re-index</Button>
        </div>
      ) : (
        <div className="dx-source-stats">
          <p className="pv-small">
            <span className="pv-tabular pv-strong">{source.facts}</span> facts
            {' · '}
            <span className="pv-tabular">{formatPercent(source.coverage)}</span> cited
          </p>
          <Meter value={source.coverage} label={`${source.title} — share cited by the agent`} />
          <p className="pv-small">Updated {formatDate(source.updatedAt)}</p>
        </div>
      )}
    </Panel>
  );
}

function StateChip({ state }: { state: SourceState }) {
  if (state === 'indexed') return <Chip icon="check" tone="default">Indexed</Chip>;
  if (state === 'indexing') return <Chip icon="refresh" tone="accent">Indexing</Chip>;
  return <Chip icon="alert" tone="muted">Failed</Chip>;
}

function SourceSkeleton() {
  return (
    <div className="pv-panel dx-source" aria-hidden="true">
      <div className="dx-source-top">
        <Skeleton width={48} height={48} shape="pill" />
        <div className="dx-source-copy">
          <Skeleton width="76%" height={14} shape="pill" />
          <Skeleton width="52%" height={11} shape="pill" />
        </div>
      </div>
      <div className="pv-chips">
        <Skeleton width={92} height={22} shape="pill" />
        <Skeleton width={80} height={22} shape="pill" />
      </div>
      <div className="dx-source-stats">
        <Skeleton width="60%" height={11} shape="pill" />
        <Skeleton height={4} shape="pill" />
        <Skeleton width="40%" height={11} shape="pill" />
      </div>
    </div>
  );
}
