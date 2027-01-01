/**
 * Single source of truth for API location and transport tuning.
 *
 * Before this file, `API_BASE` was re-derived from the same env var in four
 * separate places (apiClient, sessionApi, a since-removed waitlist client, and inline inside the
 * profile multipart helper). Four copies meant four chances to drift.
 */

const RAW_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export const API_PREFIX = '/api/v1';

/**
 * The API origin, with trailing slashes and a trailing `/api/v1` stripped.
 * `VITE_API_BASE_URL` is meant to be the bare origin, but the production value
 * on Vercel ended in `/api/v1`, so every request went to `/api/v1/api/v1/…`.
 * Accepting both forms means the setting cannot double the prefix again.
 */
export const API_BASE = RAW_BASE.replace(/\/+$/, '').replace(/\/api\/v1$/, '');

/** Every request in the app is built from this. */
export const API_URL = `${API_BASE}${API_PREFIX}`;

/**
 * A request with no response after this long is aborted. Without a timeout a
 * hung connection leaves the promise — and any spinner waiting on it — pending
 * forever.
 */
export const DEFAULT_TIMEOUT_MS = 30_000;

/** File uploads are slow; they get a longer leash than a JSON call. */
export const UPLOAD_TIMEOUT_MS = 120_000;

/**
 * Drafting a profile is two model rounds — the fact sheet, then every section
 * in parallel — and the API gives each call up to 120s. The worst honest case
 * is both rounds running long, so the client waits for both before giving up.
 */
export const GENERATION_TIMEOUT_MS = 240_000;

/** Retry budget for idempotent requests (attempts *after* the first). */
export const MAX_RETRIES = 2;

/** Base delay for exponential backoff; actual waits add jitter. */
export const RETRY_BASE_DELAY_MS = 300;

/** Ceiling on any single backoff wait, so a 429 can't stall the UI for minutes. */
export const RETRY_MAX_DELAY_MS = 4_000;

/** localStorage keys. Centralised so the store and the client cannot disagree. */
export const STORAGE_KEYS = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
} as const;
