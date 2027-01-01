import * as Sentry from '@sentry/react';

/**
 * Browser error tracking. A no-op until `VITE_SENTRY_DSN` is set (the DSN is
 * public by design; it only allows sending events). Errors only: no tracing,
 * no replay. `dataCollection` is switched off field by field because the SDK's
 * defaults send headers, cookies, bodies, query strings and user info, and a
 * reset link's `?token=` or an Authorization header must never leave the page.
 * See portvilla-BE/docs/decisions/2026-12-01-health-and-error-tracking.md.
 */
export function initErrorTracking(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: (import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ?? import.meta.env.MODE,
    tracesSampleRate: 0,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
  });
}

/** Report an error caught by our own boundary. Safe to call without a DSN. */
export function reportError(error: unknown): void {
  Sentry.captureException(error);
}
