import { useCallback, useMemo, useState } from 'react';

import {
  Icon, Button, InputField, Chip, EmptyState, IconButton, MetricRow, Modal, Panel, SectionHead,
  Segmented, Skeleton, type MetricSpec, type SegmentOption,
} from '@shared-components/ui';
import { useToast } from '@app/providers/toast';
import { useMockResource } from '../hooks/useMockResource';
import {
  demoKeys, type DemoKey,
} from '../lib/mockData';
import { formatCompact, formatDate } from '@app/lib/format';

type Visibility = 'public' | 'protected' | 'private';

const VISIBILITY: readonly SegmentOption<Visibility>[] = [
  { value: 'public', label: 'Public' },
  { value: 'protected', label: 'Link only' },
  { value: 'private', label: 'Private' },
];

const VISIBILITY_COPY: Record<Visibility, string> = {
  public: 'Anyone can find your profile and talk to the agent. It is listed and indexable.',
  protected: 'Only people with the link can reach the agent. Search engines are asked not to index it.',
  private: 'Nobody but you. The agent stops answering immediately and live sessions end.',
};

const SCOPE_COPY: Record<DemoKey['scope'], string> = {
  read: 'Reads profile and knowledge',
  write: 'Reads and edits knowledge',
  admin: 'Full access, including keys',
};

/**
 * Access — visibility and API keys. The modal, the reveal, the copy and the
 * revoke all mutate local state and report back, so a reviewer can exercise
 * the whole flow rather than looking at a picture of it.
 */
export function AccessView() {
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [revealed, setRevealed] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<DemoKey | null>(null);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftScope, setDraftScope] = useState<DemoKey['scope']>('read');
  const [added, setAdded] = useState<DemoKey[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const { showToast } = useToast();
  const notify = useCallback((title: string) => showToast({ type: 'success', title, message: '' }), [showToast]);

  const resource = useMockResource(() => demoKeys, { latency: 460 });

  const keys = useMemo(
    () => [...added, ...(resource.data ?? [])].filter((key) => !removed.includes(key.id)),
    [added, resource.data, removed],
  );

  const metrics = useMemo<MetricSpec[]>(() => {
    const requests = keys.reduce((sum, key) => sum + key.requests30d, 0);
    const idle = keys.filter((key) => key.lastUsedAt === null).length;
    return [
      { label: 'Active keys', value: String(keys.length), note: 'Across all scopes' },
      { label: 'Requests', value: formatCompact(requests), note: 'Last 30 days' },
      { label: 'Never used', value: String(idle), note: idle === 0 ? 'All keys in use' : 'Consider revoking', muted: idle === 0 },
      { label: 'Visibility', value: VISIBILITY.find((option) => option.value === visibility)!.label, note: 'Public profile' },
    ];
  }, [keys, visibility]);

  const toggleReveal = useCallback((id: string) => {
    setRevealed((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }, []);

  const copyKey = useCallback(async (key: DemoKey) => {
    // `writeText` rejects without a secure context or a permission; the demo
    // still has to say something truthful when it does.
    try {
      await navigator.clipboard.writeText(key.secret);
      notify(`“${key.label}” copied to clipboard`);
    } catch {
      notify('Clipboard blocked — reveal the key and copy it by hand');
    }
  }, [notify]);

  const createKey = useCallback(() => {
    const label = draftLabel.trim();
    if (!label) return;
    const suffix = Math.random().toString(16).slice(2, 18).padEnd(16, '0');
    setAdded((current) => [
      {
        id: `key_${suffix.slice(0, 6)}`,
        label,
        secret: `pv_live_${suffix}`,
        scope: draftScope,
        createdAt: '2026-09-02',
        lastUsedAt: null,
        requests30d: 0,
      },
      ...current,
    ]);
    setCreating(false);
    setDraftLabel('');
    setDraftScope('read');
    notify(`“${label}” created — copy it now, it is shown once`);
  }, [draftLabel, draftScope, notify]);

  const revoke = useCallback(() => {
    if (!revoking) return;
    setRemoved((current) => [...current, revoking.id]);
    notify(`“${revoking.label}” revoked`);
    setRevoking(null);
  }, [revoking, notify]);

  return (
    <div className="pv-view">
      <header className="pv-block pv-page-head">
        <p className="pv-eyebrow">Access</p>
        <h1 className="pv-display">Who can reach your agent, and with what.</h1>
      </header>

      <section className="pv-block" aria-labelledby="pv-visibility-title">
        <SectionHead
          id="pv-visibility-title"
          title="Profile visibility"
          description="Applies the moment you change it — there is no publish step."
          action={<Segmented label="Profile visibility" options={VISIBILITY} value={visibility} onChange={setVisibility} />}
        />
        <Panel>
          <div className="dx-visibility">
            <span className="pv-state-icon dx-source-icon" aria-hidden="true">
              <Icon name={visibility === 'private' ? 'eye-off' : 'eye'} size="md" />
            </span>
            <p className="pv-body">{VISIBILITY_COPY[visibility]}</p>
          </div>
        </Panel>
      </section>

      <section className="pv-block" aria-labelledby="pv-keys-summary">
        <h2 className="pv-sr" id="pv-keys-summary">Key summary</h2>
        <Panel>
          {resource.isLoading
            ? <div className="pv-metrics" aria-hidden="true">
                {[0, 1, 2, 3].map((index) => (
                  <div className="pv-metric" key={index}>
                    <Skeleton width={88} height={11} shape="pill" />
                    <Skeleton width={64} height={26} shape="block" />
                  </div>
                ))}
              </div>
            : <MetricRow label="Access summary" metrics={metrics} />}
        </Panel>
      </section>

      <section className="pv-block" aria-labelledby="pv-keys-title">
        <SectionHead
          id="pv-keys-title"
          title="API keys"
          description="A key is shown in full once. After that only the last four characters."
          action={<Button variant="primary" icon="plus" onClick={() => setCreating(true)}>New key</Button>}
        />

        {resource.isLoading ? (
          <Panel padded={false}>
            <ul className="dx-key-list">
              {[0, 1, 2].map((index) => (
                <li className="dx-key-row" key={index}>
                  <div className="dx-key-copy">
                    <Skeleton width={168} height={14} shape="pill" />
                    <Skeleton width={112} height={11} shape="pill" />
                  </div>
                  <Skeleton width={200} height={32} shape="block" />
                </li>
              ))}
            </ul>
          </Panel>
        ) : keys.length === 0 ? (
          <Panel>
            <EmptyState
              icon="key"
              title="No keys left"
              reason="You revoked every key. The embed on your site will stop answering until you issue a new one."
              action={<Button variant="primary" icon="plus" onClick={() => setCreating(true)}>Create a key</Button>}
            />
          </Panel>
        ) : (
          <Panel padded={false}>
            <ul className="dx-key-list">
              {keys.map((key) => (
                <li className="dx-key-row" key={key.id}>
                  <div className="dx-key-copy">
                    <p className="pv-h3 pv-truncate">{key.label}</p>
                    <p className="pv-small">
                      {SCOPE_COPY[key.scope]} · Created {formatDate(key.createdAt)}
                    </p>
                  </div>

                  <div className="dx-key-meta">
                    {key.lastUsedAt === null
                      ? <Chip icon="minus" tone="muted">Never used</Chip>
                      : <Chip icon="check">Used {formatDate(key.lastUsedAt)}</Chip>}
                    <span className="pv-small pv-tabular">{formatCompact(key.requests30d)} req / 30d</span>
                  </div>

                  <div className="dx-key-actions">
                    <span className="dx-key-value">
                      {revealed.includes(key.id) ? key.secret : `pv_live_••••••••${key.secret.slice(-4)}`}
                      <IconButton
                        label={revealed.includes(key.id) ? `Hide ${key.label}` : `Reveal ${key.label}`}
                        name={revealed.includes(key.id) ? 'eye-off' : 'eye'}
                        onClick={() => toggleReveal(key.id)}
                      />
                    </span>
                    <IconButton label={`Copy ${key.label}`} name="copy" onClick={() => void copyKey(key)} />
                    <IconButton label={`Revoke ${key.label}`} name="trash" onClick={() => setRevoking(key)} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </section>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New API key"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreating(false)}>Cancel</Button>
            <Button variant="primary" icon="key" disabled={draftLabel.trim() === ''} onClick={createKey}>
              Create key
            </Button>
          </>
        }
      >
        <InputField
          label="Label"
          value={draftLabel}
          placeholder="Where will this key be used?"
          autoComplete="off"
          hint="Shown in this list and in the request log. Name it after the place it lives."
          onChange={(event) => setDraftLabel(event.target.value)}
        />

        <div className="pv-field-chrome">
          <span className="pv-label" id="pv-key-scope">Scope</span>
          <Segmented
            label="Key scope"
            options={[
              { value: 'read', label: 'Read' },
              { value: 'write', label: 'Write' },
              { value: 'admin', label: 'Admin' },
            ] as const}
            value={draftScope}
            onChange={setDraftScope}
          />
          <p className="pv-field-hint">{SCOPE_COPY[draftScope]}</p>
        </div>
      </Modal>

      <Modal
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        title={`Revoke “${revoking?.label ?? ''}”?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRevoking(null)}>Keep it</Button>
            <Button variant="danger" icon="trash" onClick={revoke}>Revoke key</Button>
          </>
        }
      >
        <p className="pv-body">
          Anything using this key stops working immediately, and it cannot be restored.
          {revoking && revoking.requests30d > 0
            ? ` It handled ${formatCompact(revoking.requests30d)} requests in the last 30 days.`
            : ' It has never been used, so nothing should break.'}
        </p>
      </Modal>
    </div>
  );
}
