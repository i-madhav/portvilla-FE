import { lazy, Suspense } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';

import { OverviewView } from './views/OverviewView';
import { ConversationsView } from './views/ConversationsView';
import { KnowledgeView } from './views/KnowledgeView';
import { AccessView } from './views/AccessView';
import { SpecimenView } from './views/SpecimenView';

// The two modules that import `demo.css` load lazily. These routes mount in
// dev only (`@routes/index`), and a CSS import reached statically would still
// ship in the production stylesheet even after the JS is dropped.
const DemoDashboardLayout = /* @__PURE__ */ lazy(() =>
  import('./DemoDashboardLayout').then((m) => ({ default: m.DemoDashboardLayout })),
);
const SlidesView = /* @__PURE__ */ lazy(() =>
  import('./views/SlidesView').then((m) => ({ default: m.SlidesView })),
);

/**
 * Demo dashboard routes — a design review artifact, deliberately outside the
 * shipping `/dashboard` tree and outside `ProtectedRoute`, so reviewers can
 * open it without an account and nothing here can affect a real profile.
 *
 * The whole feature is these views plus `demo.css`, `mockData.ts` and
 * `slideFixtures.ts`. `/demo/slides` is the slide specimen (docs/plan Phase 4):
 * every template on the real stage, no account needed.
 * Mounted only under `vite dev` (see `devOnlyRoutes` in `@routes/index`).
 * Deleting `src/pages/demo-dashboard/` and the lines this array is wired up
 * with in `@routes/index` removes it completely.
 */
export const demoDashboardRoutes: RouteObject[] = [
  {
    path: '/demo/dashboard',
    element: (
      <Suspense fallback={null}>
        <DemoDashboardLayout />
      </Suspense>
    ),
    children: [
      { index: true, element: <Navigate to="overview" replace /> },
      { path: 'overview', element: <OverviewView /> },
      { path: 'conversations', element: <ConversationsView /> },
      { path: 'knowledge', element: <KnowledgeView /> },
      { path: 'access', element: <AccessView /> },
      { path: 'specimen', element: <SpecimenView /> },
    ],
  },
  {
    path: '/demo/slides',
    element: (
      <Suspense fallback={null}>
        <SlidesView />
      </Suspense>
    ),
  },
];
