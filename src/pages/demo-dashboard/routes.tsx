import { Navigate, type RouteObject } from 'react-router-dom';

import { DemoDashboardLayout } from './DemoDashboardLayout';
import { OverviewView } from './views/OverviewView';
import { ConversationsView } from './views/ConversationsView';
import { KnowledgeView } from './views/KnowledgeView';
import { AccessView } from './views/AccessView';
import { SlidesView } from './views/SlidesView';

/**
 * Demo dashboard routes — a design review artifact, deliberately outside the
 * shipping `/dashboard` tree and outside `ProtectedRoute`, so reviewers can
 * open it without an account and nothing here can affect a real profile.
 *
 * The whole feature is these views plus `demo.css`, `mockData.ts` and
 * `slideFixtures.ts`. `/demo/slides` is the slide specimen (docs/plan Phase 4):
 * every template on the real stage, no account needed.
 * Deleting `src/pages/demo-dashboard/` and the two lines this array is wired
 * up with in `@routes/index` removes it completely.
 */
export const demoDashboardRoutes: RouteObject[] = [
  {
    path: '/demo/dashboard',
    element: <DemoDashboardLayout />,
    children: [
      { index: true, element: <Navigate to="overview" replace /> },
      { path: 'overview', element: <OverviewView /> },
      { path: 'conversations', element: <ConversationsView /> },
      { path: 'knowledge', element: <KnowledgeView /> },
      { path: 'access', element: <AccessView /> },
    ],
  },
  { path: '/demo/slides', element: <SlidesView /> },
];
