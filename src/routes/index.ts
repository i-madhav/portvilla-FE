import type { RouteObject } from 'react-router-dom';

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

// Route configuration constants
export const ROUTES = {
  HOME: '/',
  NOT_FOUND: '*',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_EMAIL: '/verify-email',
  ONBOARDING: '/onboarding',
  DASHBOARD: '/dashboard',
  OVERVIEW: '/dashboard/overview',
  KNOWLEDGE: '/dashboard/knowledge',
  AGENT: '/dashboard/agent',
  /** Old address of the agent page; redirects to `AGENT` so bookmarks keep working. */
  CONFIGURATION: '/dashboard/configuration',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];
