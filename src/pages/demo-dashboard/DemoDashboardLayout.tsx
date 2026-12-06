import { useCallback, useMemo, useState } from 'react';
import { Outlet, useSearchParams } from 'react-router-dom';

import '@pages/dashboard/dashboard.css';
import './demo.css';
import { Rail, type RailItem } from '@pages/dashboard/components/Rail';
import { SandField } from '@pages/dashboard/components/SandField';
import { useMockResource } from './hooks/useMockResource';
import { demoConversations, demoSources, openGaps } from './lib/mockData';

/**
 * The demo shell — the production shell's ground, rail and stage, driven by
 * mock data. It exists so the Conversations and Access views, which specify
 * features the API does not have yet, can be reviewed as working screens.
 * Delete `src/pages/demo-dashboard/` and its two lines in `@routes/index` the
 * day those features ship.
 */
export function DemoDashboardLayout() {
  const [expanded, setExpanded] = useState(true);
  const toggle = useCallback(() => setExpanded((open) => !open), []);

  // Produced locally with the same latency the real summary query would have,
  // so the rail shows its loading behaviour rather than popping in fully formed.
  const summary = useMockResource(
    () => ({
      openGaps: openGaps(demoConversations).length,
      unindexed: demoSources.filter((source) => source.state !== 'indexed').length,
    }),
    { latency: 400 },
  );

  const items = useMemo<RailItem[]>(() => [
    { to: 'overview', label: 'Overview', description: 'Agents & setup', icon: 'activity' },
    { to: 'conversations', label: 'Conversations', description: 'Sessions & gaps', icon: 'messages', count: summary.data?.openGaps },
    { to: 'knowledge', label: 'Knowledge', description: 'What the agent knows', icon: 'library', count: summary.data?.unindexed },
    { to: 'access', label: 'Access', description: 'Keys & visibility', icon: 'key' },
    { to: 'specimen', label: 'System', description: 'Buttons, tags, table', icon: 'layers' },
  ], [summary.data]);

  // UI v2: the demo previews the app density; `?density=expressive` shows the
  // old scale for comparison (the specimen view has the switch).
  const [params] = useSearchParams();
  const density = params.get('density') === 'expressive' ? undefined : 'app';

  return (
    <div className="pv-root" data-density={density}>
      <SandField />
      <div className="pv-shell">
        <div className="pv-frame" data-expanded={expanded ? 'true' : 'false'}>
          <Rail
            items={items}
            expanded={expanded}
            onToggle={toggle}
            account={{ name: 'Ilaria Rossi', handle: 'portvilla.in/ilaria', image: null, url: '/ilaria', isLive: true }}
            onLogout={() => undefined}
          />
          <main className="pv-stage" id="pv-stage" tabIndex={-1}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
