import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The demo's single data boundary.
 *
 * Every view reads its data through this hook and nothing else, so migrating to
 * the real dashboard means replacing the hook body with the matching
 * `@api-hooks` query — the `{ data, isLoading, isError, refetch }` shape here is
 * deliberately the same one `useOwnProfileQuery` and `useSessionActivity`
 * already return, so call sites do not change.
 *
 * `failFirst` exists so the error path is reviewable without a debug control on
 * screen: the resource that is meant to be broken fails its first load and
 * succeeds on retry, exactly as a transient index failure would.
 */
export interface MockResource<T> {
  data: T | undefined;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => void;
}

interface Options {
  /** Simulated round trip, ms. */
  latency?: number;
  /** Reject the very first load, then succeed. */
  failFirst?: boolean;
  /** Re-run whenever any of these change, showing the fetching state again. */
  deps?: readonly unknown[];
}

export function useMockResource<T>(
  produce: () => T,
  { latency = 520, failFirst = false, deps = [] }: Options = {},
): MockResource<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(true);
  const [isError, setIsError] = useState(false);
  const [nonce, setNonce] = useState(0);

  // Kept in refs so a changing `produce` closure does not restart the request:
  // the effect below must depend only on `deps` and `nonce`, matching how a
  // query key behaves.
  const produceRef = useRef(produce);
  produceRef.current = produce;
  const attempts = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setIsFetching(true);
    setIsError(false);

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      attempts.current += 1;
      if (failFirst && attempts.current === 1) {
        setIsError(true);
        setData(undefined);
      } else {
        setData(produceRef.current());
      }
      setIsLoading(false);
      setIsFetching(false);
    }, latency);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, latency, failFirst, ...deps]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  return { data, isLoading, isError, isFetching, refetch };
}
