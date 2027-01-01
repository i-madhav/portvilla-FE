import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAppSelector } from '@stores/store';
import { ROUTES } from '@routes/index';

interface AuthRouteProps {
  children?: ReactNode;
}

/**
 * Route guard — redirects authenticated users to the dashboard.
 * Used for login / signup / forgot-password etc.
 */
export function AuthRoute({ children }: AuthRouteProps) {
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  // Set by ProtectedRoute: the page they asked for before signing in.
  const from = (useLocation().state as { from?: string } | null)?.from;

  if (accessToken) {
    return <Navigate to={from ?? ROUTES.DASHBOARD} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
