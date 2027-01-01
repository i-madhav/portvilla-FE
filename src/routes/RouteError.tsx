import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button, StatusPage } from '@shared-components/ui';
import { reportError } from '@app/lib/monitoring/sentry';

/**
 * The root error boundary. Without it a render error shows React Router's
 * developer screen to the visitor. It reports real errors (not router
 * responses such as a 404) and offers the one way out: reload.
 */
export function RouteError() {
  const error = useRouteError();

  useEffect(() => {
    if (!isRouteErrorResponse(error)) reportError(error);
  }, [error]);

  return (
    <StatusPage
      title="Something went wrong"
      body="This page hit an error. It has been reported. Reload to try again."
      action={<Button variant="primary" icon="refresh" onClick={() => window.location.reload()}>Reload</Button>}
    />
  );
}
