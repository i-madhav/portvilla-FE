import type { RouteObject } from 'react-router-dom';

// First, so the paths exist before any page below loads.
export { ROUTES, type RoutePath } from './paths';

import { authRoutes } from './auth.routes';
import { publicRoutes } from './publicRoutes';
import { onboardingRoutes } from './onboarding.routes';
import { dashboardRoutes } from './dashboard.routes';
import { publicProfileRoutes } from './publicProfile.routes';
import { demoDashboardRoutes } from '@pages/demo-dashboard/routes';
import { notFoundRoutes } from './notFound.routes';

// The demo dashboard and slide specimen are design-review tools: mounted in
// `vite dev` only. Vite replaces import.meta.env.DEV with `false` in a
// production build, so the routes and their code drop out of the bundle.
const devOnlyRoutes: RouteObject[] = import.meta.env.DEV ? demoDashboardRoutes : [];

// Combine route modules — more will be added as features grow.
// publicProfileRoutes (/:username) stays last: React Router ranks static paths
// above the dynamic segment, but keeping it last makes the "match everything
// else as a username" intent explicit.
export const routes: RouteObject[] = [
  ...publicRoutes,
  ...authRoutes,
  ...onboardingRoutes,
  ...dashboardRoutes,
  ...devOnlyRoutes,
  ...publicProfileRoutes,
  ...notFoundRoutes,
];

// Export individual route modules for testing or specific use cases
export { authRoutes, publicRoutes, onboardingRoutes, dashboardRoutes, publicProfileRoutes };
