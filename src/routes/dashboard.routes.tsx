import { Navigate, type RouteObject } from 'react-router-dom';
import { ProtectedRoute } from '@shared-components/routes/ProtectedRoute';
import { DashboardLayout } from '@pages/dashboard/DashboardLayout';
import { OverviewView } from '@pages/dashboard/views/OverviewView';
import { ConversationsView } from '@pages/dashboard/views/ConversationsView';
import { QuestionsView } from '@pages/dashboard/views/QuestionsView';
import { KnowledgeHomeView } from '@pages/dashboard/views/KnowledgeHomeView';
import { KnowledgeView } from '@pages/dashboard/views/KnowledgeView';
import { AgentView } from '@pages/dashboard/views/AgentView';
import { DEFAULT_AGENT_PANEL } from '@pages/dashboard/lib/agentPanels';
import { OwnPage } from '@pages/public-profile/OwnPage';
import { ROUTES } from './paths';

/**
 * Dashboard routes — the authenticated home. Each workspace is its own path so
 * it can be linked, bookmarked and reached with the Back button; the shared
 * shell (profile fetch, sidebar, unsaved-changes guard) lives in DashboardLayout.
 * Users without a profile are bounced to onboarding by the layout itself.
 */
export const dashboardRoutes: RouteObject[] = [
  // Without the dashboard around it: Page preview shows it in a frame.
  { path: ROUTES.OWN_PAGE, element: <ProtectedRoute><OwnPage /></ProtectedRoute> },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="overview" replace /> },
      { path: 'overview', element: <OverviewView /> },
      // One route, so the list stays as it was when another talk is opened.
      { path: 'conversations/:talkId?', element: <ConversationsView /> },
      { path: 'questions', element: <QuestionsView /> },
      {
        path: 'knowledge',
        children: [
          { index: true, element: <KnowledgeHomeView /> },
          { path: ':section', element: <KnowledgeView /> },
        ],
      },
      {
        path: 'agent',
        children: [
          { index: true, element: <Navigate to={DEFAULT_AGENT_PANEL} replace /> },
          { path: ':panel', element: <AgentView /> },
        ],
      },
      // Renamed in UI v2 Phase 1; old bookmarks land on the new page.
      { path: 'configuration', element: <Navigate to="../agent" replace /> },
    ],
  },
];
