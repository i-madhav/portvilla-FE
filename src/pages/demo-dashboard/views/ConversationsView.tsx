import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Icon, Button, Checkbox, Chip, DetailItem, Drawer, EmptyState, MetricRow, Panel,
  SearchInput, SectionHead, Segmented, Skeleton, Tabs,
  type MetricSpec, type SegmentOption, type TabOption,
} from '@shared-components/ui';
import { useToast } from '@app/providers/toast';
import { useMockResource } from '../hooks/useMockResource';
import {
  DEMO_TODAY, demoAgents, demoConversations, totalsFor,
  type ConversationOutcome, type DemoConversation,
} from '../lib/mockData';
import { formatCompact, formatDate, formatDateTime, formatDuration, formatPercent } from '@app/lib/format';

type RangeKey = '7d' | '14d' | '30d';
type OutcomeFilter = 'all' | ConversationOutcome;
type SortKey = 'startedAt' | 'durationSec' | 'turns';

const RANGES: readonly SegmentOption<RangeKey>[] = [
  { value: '7d', label: '7 days' },
  { value: '14d', label: '14 days' },
  { value: '30d', label: '30 days' },
];

const RANGE_DAYS: Record<RangeKey, number> = { '7d': 7, '14d': 14, '30d': 30 };
const PAGE_SIZE = 8;

const OUTCOME_LABEL: Record<ConversationOutcome, string> = {
  answered: 'Answered',
  'handed-off': 'Handed off',
  abandoned: 'Abandoned',
};

/**
 * Conversations — the working view. Date range, search, outcome tabs, sorting,
 * pagination, multi-select and a detail drawer are all driven by local state
 * over the mock module; none of them are decorative.
 */
export function ConversationsView() {
  const [range, setRange] = useState<RangeKey>('14d');
  const [query, setQuery] = useState('');
  const [outcome, setOutcome] = useState<OutcomeFilter>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'startedAt', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const { showToast } = useToast();
  const notify = useCallback((title: string) => showToast({ type: 'success', title, message: '' }), [showToast]);

  // The range is the only filter the server would own, so it is the only one
  // that re-runs the request; search, tabs and sort are applied client-side to
  // the returned page, which is how the real endpoint behaves too.
  const resource = useMockResource(
    () => {
      const cutoff = new Date(`${DEMO_TODAY}T23:59:59Z`);
      cutoff.setUTCDate(cutoff.getUTCDate() - RANGE_DAYS[range]);
      return demoConversations.filter((row) => new Date(row.startedAt) >= cutoff);
    },
    { latency: 480, deps: [range] },
  );

  const rows = useMemo(() => resource.data ?? [], [resource.data]);

  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      row.visitor.toLowerCase().includes(needle) || row.opener.toLowerCase().includes(needle));
  }, [rows, query]);

  const filtered = useMemo(
    () => (outcome === 'all' ? searched : searched.filter((row) => row.outcome === outcome)),
    [searched, outcome],
  );

  const sorted = useMemo(() => {
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sort.key === 'startedAt') return factor * a.startedAt.localeCompare(b.startedAt);
      // A live session has no duration yet; it sorts to the top either way
      // rather than being treated as a zero-second call.
      if (sort.key === 'durationSec') {
        if (a.durationSec === null) return -1;
        if (b.durationSec === null) return 1;
        return factor * (a.durationSec - b.durationSec);
      }
      return factor * (a.turns - b.turns);
    });
  }, [filtered, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageRows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Any change to what is being listed invalidates the current page number and
  // any selection made on a row that may no longer be visible.
  useEffect(() => { setPage(1); }, [range, query, outcome, sort]);
  useEffect(() => { setSelected([]); }, [range]);

  const tabs = useMemo<TabOption<OutcomeFilter>[]>(() => [
    { value: 'all', label: 'All', count: searched.length },
    { value: 'answered', label: 'Answered', count: searched.filter((r) => r.outcome === 'answered').length },
    { value: 'handed-off', label: 'Handed off', count: searched.filter((r) => r.outcome === 'handed-off').length },
    { value: 'abandoned', label: 'Abandoned', count: searched.filter((r) => r.outcome === 'abandoned').length },
  ], [searched]);

  const totals = useMemo(() => totalsFor(filtered), [filtered]);
  const metrics = useMemo<MetricSpec[]>(() => [
    { label: 'Conversations', value: formatCompact(totals.conversations), note: `In the last ${RANGE_DAYS[range]} days` },
    { label: 'Resolved without help', value: formatPercent(totals.resolutionRate), note: `${totals.answered} of ${totals.conversations}`, tone: totals.resolutionRate >= 0.7 ? 'up' : 'flat' },
    { label: 'Avg. length', value: formatDuration(totals.avgDurationSec), note: 'Completed sessions', muted: totals.avgDurationSec === null },
    { label: 'Time with visitors', value: formatDuration(totals.totalDurationSec), note: 'Total completed time' },
  ], [totals, range]);

  const toggleRow = useCallback((id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }, []);

  const pageIds = pageRows.map((row) => row.id);
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const someOnPageSelected = pageIds.some((id) => selected.includes(id));

  const toggleAll = useCallback(() => {
    setSelected((current) => (
      allOnPageSelected ? current.filter((id) => !pageIds.includes(id)) : [...new Set([...current, ...pageIds])]
    ));
    // `pageIds` is derived from state that already gates this callback's use.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allOnPageSelected, pageIds.join(',')]);

  const clearFilters = useCallback(() => {
    setQuery('');
    setOutcome('all');
  }, []);

  const open = openId ? sorted.find((row) => row.id === openId) ?? null : null;
  const filtersActive = query.trim() !== '' || outcome !== 'all';

  return (
    <div className="pv-view">
      <header className="pv-block pv-page-head">
        <p className="pv-eyebrow">Conversations</p>
        <h1 className="pv-display">Every session your agent has held.</h1>
      </header>

      <section className="pv-block" aria-labelledby="pv-conv-summary">
        <h2 className="pv-sr" id="pv-conv-summary">Summary</h2>
        <Panel>
          {resource.isFetching
            ? <MetricSkeleton />
            : <MetricRow label="Conversation summary" metrics={metrics} />}
        </Panel>
      </section>

      <section className="pv-block" aria-labelledby="pv-conv-list">
        <SectionHead
          id="pv-conv-list"
          title="Session log"
          description="Newest first. Open a row to see what was asked and what was cited."
          action={<Segmented label="Date range" options={RANGES} value={range} onChange={setRange} />}
        />

        <div className="pv-toolbar">
          <div className="pv-toolbar-grow">
            <SearchInput
              label="Search conversations by visitor or opening question"
              placeholder="Search visitor or question…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <Button
            icon="close"
            variant="ghost"
            disabled={!filtersActive}
            onClick={clearFilters}
          >
            Clear filters
          </Button>
        </div>

        <Tabs label="Filter by outcome" options={tabs} value={outcome} onChange={setOutcome}>
          {selected.length > 0 ? (
            <div className="pv-selection">
              <span className="pv-h3">{selected.length} selected</span>
              <span className="pv-small">Exports as a transcript bundle the agent can re-index.</span>
              <span className="pv-spacer" />
              <Button icon="transcript" onClick={() => notify(`${selected.length} transcripts queued for export`)}>
                Export
              </Button>
              <Button variant="ghost" onClick={() => setSelected([])}>Deselect</Button>
            </div>
          ) : null}

          {resource.isFetching ? (
            <Panel padded={false}><TableSkeleton /></Panel>
          ) : pageRows.length === 0 ? (
            <Panel>
              <EmptyState
                icon="search"
                title="Nothing matches these filters"
                reason={
                  filtersActive
                    ? 'No conversation in this window matches the search and outcome you picked.'
                    : range === '30d'
                      ? 'Your agent has not held a conversation yet. Share your visitor link to start one.'
                      : `Nothing in the last ${RANGE_DAYS[range]} days. There may be older sessions.`
                }
                action={
                  filtersActive
                    ? <Button icon="refresh" onClick={clearFilters}>Clear filters</Button>
                    : range === '30d'
                      ? <Button variant="primary" icon="link">Copy visitor link</Button>
                      : <Button icon="calendar" onClick={() => setRange('30d')}>Widen to 30 days</Button>
                }
              />
            </Panel>
          ) : (
            <>
              <Panel padded={false} className="pv-table-wrap">
                <div className="pv-table-scroll">
                  <table className="pv-table">
                    <caption className="pv-sr">
                      Conversations, {sorted.length} matching, page {page} of {pageCount}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col" className="pv-table-select-col">
                          <Checkbox
                            label={allOnPageSelected ? 'Deselect all rows on this page' : 'Select all rows on this page'}
                            checked={allOnPageSelected}
                            indeterminate={!allOnPageSelected && someOnPageSelected}
                            onChange={toggleAll}
                          />
                        </th>
                        <th scope="col">Visitor & opening question</th>
                        <SortHeader label="Started" sortKey="startedAt" sort={sort} onSort={setSort} />
                        <SortHeader label="Length" sortKey="durationSec" sort={sort} onSort={setSort} />
                        <SortHeader label="Turns" sortKey="turns" sort={sort} onSort={setSort} />
                        <th scope="col">Outcome</th>
                        <th scope="col"><span className="pv-sr">Open detail</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row) => (
                        <tr key={row.id} data-selected={selected.includes(row.id) ? 'true' : 'false'}>
                          <td>
                            <Checkbox
                              label={`Select conversation with ${row.visitor}`}
                              checked={selected.includes(row.id)}
                              onChange={() => toggleRow(row.id)}
                            />
                          </td>
                          <th scope="row">
                            <span className="pv-cell-primary">
                              <span className="pv-h3 pv-truncate">{row.visitor}</span>
                              <span className="pv-small pv-truncate" title={row.opener}>{row.opener}</span>
                            </span>
                          </th>
                          <td className="pv-small pv-tabular">{formatDateTime(row.startedAt)}</td>
                          <td className="pv-tabular">
                            {row.durationSec === null
                              ? <Chip icon="mic" tone="live">Live</Chip>
                              : formatDuration(row.durationSec)}
                          </td>
                          <td className="pv-tabular">{row.turns}</td>
                          <td><OutcomeChip outcome={row.outcome} /></td>
                          <td>
                            <button
                              type="button"
                              className="pv-row-open pv-focusable"
                              onClick={() => setOpenId(row.id)}
                            >
                              Open<Icon name="arrow-right" size="sm" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>

              {/* Under 640px a 7-column table is a scroll trap, so the same rows
                  reflow into cards with the same actions. */}
              <ul className="pv-card-list">
                {pageRows.map((row) => (
                  <li key={row.id}>
                    <Panel interactive className="dx-conv-card">
                      <div className="dx-conv-card-top">
                        <Checkbox
                          label={`Select conversation with ${row.visitor}`}
                          checked={selected.includes(row.id)}
                          onChange={() => toggleRow(row.id)}
                        />
                        <span className="pv-h3 pv-truncate">{row.visitor}</span>
                        <OutcomeChip outcome={row.outcome} />
                      </div>
                      <p className="pv-small pv-clamp-2">{row.opener}</p>
                      <div className="dx-conv-card-foot">
                        <span className="pv-small pv-tabular">
                          {formatDateTime(row.startedAt)} · {row.durationSec === null ? 'Live' : formatDuration(row.durationSec)} · {row.turns} turns
                        </span>
                        <button type="button" className="pv-row-open pv-focusable" onClick={() => setOpenId(row.id)}>
                          Open<Icon name="arrow-right" size="sm" />
                        </button>
                      </div>
                    </Panel>
                  </li>
                ))}
              </ul>

              <div className="pv-pager">
                <p className="pv-small pv-tabular">
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, sorted.length)} of {sorted.length}
                </p>
                <div className="pv-pager-controls">
                  <Button icon="chevron-left" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <p className="pv-small pv-tabular">Page {page} of {pageCount}</p>
                  <Button iconEnd="arrow-right" disabled={page === pageCount} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </Tabs>
      </section>

      <Drawer
        open={open !== null}
        onClose={() => setOpenId(null)}
        title={open?.visitor ?? ''}
        subtitle={open ? `${formatDateTime(open.startedAt)} · ${open.kind === 'guest' ? 'Visitor' : 'Signed-in'}` : undefined}
        footer={
          <>
            <Button variant="primary" icon="transcript" onClick={() => notify('Transcript copied')}>
              Copy transcript
            </Button>
            <Button onClick={() => setOpenId(null)}>Close</Button>
          </>
        }
      >
        {open ? <ConversationDetail row={open} /> : null}
      </Drawer>
    </div>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────────────

function OutcomeChip({ outcome }: { outcome: ConversationOutcome }) {
  // Meaning is never carried by colour alone here: each outcome has its own
  // icon and its own word, and only "handed off" is tinted.
  const icon = outcome === 'answered' ? 'check' : outcome === 'handed-off' ? 'alert' : 'minus';
  const tone = outcome === 'handed-off' ? 'accent' : outcome === 'abandoned' ? 'muted' : 'default';
  return <Chip icon={icon} tone={tone}>{OUTCOME_LABEL[outcome]}</Chip>;
}

function SortHeader({ label, sortKey, sort, onSort }: {
  label: string;
  sortKey: SortKey;
  sort: { key: SortKey; dir: 'asc' | 'desc' };
  onSort: (next: { key: SortKey; dir: 'asc' | 'desc' }) => void;
}) {
  const active = sort.key === sortKey;
  return (
    <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        className="pv-sort pv-focusable"
        data-active={active ? 'true' : 'false'}
        data-dir={active ? sort.dir : undefined}
        onClick={() => onSort({ key: sortKey, dir: active && sort.dir === 'desc' ? 'asc' : 'desc' })}
      >
        {label}
        <Icon name="sort" size="sm" />
      </button>
    </th>
  );
}

function ConversationDetail({ row }: { row: DemoConversation }) {
  const agent = demoAgents.find((candidate) => candidate.id === row.agentId);
  return (
    <>
      <section>
        <p className="pv-eyebrow">Opening question</p>
        <p className="pv-body pv-drawer-quote">“{row.opener}”</p>
      </section>

      <dl className="pv-detail-grid">
        <DetailItem label="Agent">{agent?.name ?? 'Unknown'}</DetailItem>
        <DetailItem label="Outcome">{OUTCOME_LABEL[row.outcome]}</DetailItem>
        <DetailItem label="Length">
          {row.durationSec === null ? 'Still running' : formatDuration(row.durationSec)}
        </DetailItem>
        <DetailItem label="Turns"><span className="pv-tabular">{row.turns}</span></DetailItem>
      </dl>

      <section>
        <p className="pv-eyebrow">Facts cited</p>
        {row.citedSources.length === 0 ? (
          <p className="pv-small pv-drawer-note">
            Nothing was cited — the agent answered from its persona alone.
          </p>
        ) : (
          <div className="pv-chips pv-drawer-note">
            {row.citedSources.map((source) => <Chip key={source} icon="file">{source}</Chip>)}
          </div>
        )}
      </section>

      {row.gap ? (
        <section>
          <p className="pv-eyebrow">Could not answer</p>
          <p className="pv-body pv-drawer-note">{row.gap}</p>
          <Button icon="plus" className="pv-drawer-note">Add this to knowledge</Button>
        </section>
      ) : null}

      <p className="pv-small pv-mono">{row.id} · {formatDate(row.startedAt)}</p>
    </>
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

function TableSkeleton() {
  return (
    <div className="dx-table-skeleton" aria-label="Loading conversations" role="status">
      {Array.from({ length: 6 }, (_, index) => (
        <div className="dx-table-skeleton-row" key={index}>
          <Skeleton width={20} height={20} shape="block" />
          <div className="dx-table-skeleton-cell">
            <Skeleton width="46%" height={13} shape="pill" />
            <Skeleton width="78%" height={11} shape="pill" />
          </div>
          <Skeleton width={96} height={12} shape="pill" />
          <Skeleton width={56} height={12} shape="pill" />
          <Skeleton width={88} height={22} shape="pill" />
        </div>
      ))}
    </div>
  );
}
