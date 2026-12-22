import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '@stores/store';
import { clearTokensAndState } from '@stores/authSlice';
import { isTokenExpired, refreshAccessToken } from '@app/lib/api';
import { ROUTES } from '@routes/index';

interface ProtectedRouteProps {
  children?: ReactNode;
}

/**
 * Protected route — sends signed-out visitors to the login page, which brings
 * them back here afterwards (`state.from`).
 *
 * An expired access token is not signed out while the refresh token is good:
 * it is exchanged first, and the page waits for that. Rendering before it
 * finishes would fire requests the server rejects; giving up at once signed
 * owners out every time they came back to an open tab.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { accessToken, refreshToken } = useAppSelector((s) => s.auth);
  const isAuthenticated = !isTokenExpired(accessToken);
  const canRefresh = !isAuthenticated && !isTokenExpired(refreshToken);

  useEffect(() => {
    if (isAuthenticated) return;
    if (canRefresh) {
      // Single-flight: shared with any 401 already refreshing.
      void refreshAccessToken().then((fresh) => { if (!fresh) dispatch(clearTokensAndState()); });
    }
    // Clear a stale token so it isn't reused on the next load.
    else if (accessToken) dispatch(clearTokensAndState());
  }, [accessToken, isAuthenticated, canRefresh, dispatch]);

  if (canRefresh) return null;
  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
