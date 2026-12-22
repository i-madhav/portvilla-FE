import { useMemo } from 'react';
import { Outlet } from 'react-router-dom';

import '@pages/dashboard/dashboard.css';
import './demo.css';
import { AppShell } from '@pages/dashboard/components/AppShell';
import type { NavItem } from '@pages/dashboard/components/Sidebar';
import { useMockResource } from './hooks/useMockResource';
import { demoConversations, demoSources, openGaps } from './lib/mockData';

const BASE = '/demo/dashboard';

/**
 * The demo shell — the production app frame driven by mock data. It exists so
 * the Conversations and Access views, which specify features the API does not
 * have yet, can be reviewed as working screens. Delete
 * `src/pages/demo-dashboard/` and its two lines in `@routes/index` the day
 * those features ship.
 */
export function DemoDashboardLayout() {
  // Produced locally with the same latency the real summary query would have,
  // so the sidebar shows its loading behaviour rather than popping in fully formed.
  const summary = useMockResource(
    () => ({
      openGaps: openGaps(demoConversations).length,
      unindexed: demoSources.filter((source) => source.state !== 'indexed').length,
    }),
    { latency: 400 },
  );

  const items = useMemo<NavItem[]>(() => [
    { to: `${BASE}/overview`, label: 'Overview', icon: 'activity' },
    { to: `${BASE}/conversations`, label: 'Conversations', icon: 'messages', count: summary.data?.openGaps },
    { to: `${BASE}/knowledge`, label: 'Knowledge', icon: 'library', count: summary.data?.unindexed },
    { to: `${BASE}/access`, label: 'Access', icon: 'key' },
    { to: `${BASE}/specimen`, label: 'System', icon: 'layers' },
  ], [summary.data]);

  return (
    <AppShell
      items={items}
      account={{ name: 'Ilaria Rossi', handle: 'portvilla.in/ilaria', image: null, url: '/ilaria', visibility: 'public', accessPath: `${BASE}/access` }}
      onLogout={() => undefined}
    >
      <Outlet />
    </AppShell>
  );
}
