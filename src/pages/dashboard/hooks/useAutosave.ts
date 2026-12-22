import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUpdateProfile } from '@api-hooks/profile/useProfileHooks';
import type { ProfileDataResponseDto } from '@typings/profileApi';
import { applyEdits, mergeEdits, withoutEdits, type Edits } from '../lib/autosave';

/** Long enough to gather a typed word, short enough to feel immediate. */
const DEBOUNCE_MS = 700;

export type SaveStatus =
  | { state: 'idle' | 'saving' | 'saved' }
  | { state: 'error'; message: string };

export interface Autosave {
  /** The profile with unsaved edits applied. Render from this, never from the store. */
  profile: ProfileDataResponseDto | null;
  status: SaveStatus;
  /** True while an edit exists that the server has not confirmed. */
  hasUnsaved: boolean;
  /** Queue an edit. It shows at once and is sent after a short pause. */
  save: (edits: Edits) => void;
  /** Send an edit now. Rejects when it was refused; a refused edit is not kept. */
  commit: (edits: Edits) => Promise<void>;
  /** Send whatever is queued now: Retry, and before leaving. */
  flush: () => Promise<void>;
}

/**
 * One queue for every edit in the dashboard. Requests go out one at a time, so
 * an older save can never land on top of a newer one. A failed save keeps its
 * edits on screen and in the queue: nothing typed is lost, and Retry or the
 * next edit sends them again.
 */
export function useAutosave(server: ProfileDataResponseDto | null): Autosave {
  const { mutateAsync } = useUpdateProfile({ quiet: true });
  const [queued, setQueued] = useState<Edits | null>(null);
  const [sending, setSending] = useState<Edits | null>(null);
  const [status, setStatus] = useState<SaveStatus>({ state: 'idle' });

  // The refs are the truth for the async code; the state mirrors them for render.
  const queue = useRef<Edits | null>(null);
  const timer = useRef<number>();
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  const setQueue = useCallback((next: Edits | null) => {
    queue.current = next;
    setQueued(next);
  }, []);

  /** Runs `job` after every request already under way. */
  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = chain.current.then(job, job);
    chain.current = run.catch(() => undefined);
    return run;
  }, []);

  const send = useCallback(async (edits: Edits) => {
    setSending(edits);
    setStatus({ state: 'saving' });
    try {
      await mutateAsync(edits);
      setStatus(queue.current ? { state: 'saving' } : { state: 'saved' });
    } finally {
      setSending(null);
    }
  }, [mutateAsync]);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    return enqueue(async () => {
      const edits = queue.current;
      if (!edits) return;
      setQueue(null);
      try {
        await send(edits);
      } catch (error) {
        // Anything typed while it was failing is newer, so it wins.
        setQueue(queue.current ? mergeEdits(edits, queue.current) : edits);
        window.clearTimeout(timer.current);
        setStatus({ state: 'error', message: (error as Error).message });
      }
    });
  }, [enqueue, send, setQueue]);

  /** Send the queue after a pause. */
  const schedule = useCallback(() => {
    setStatus({ state: 'saving' });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), DEBOUNCE_MS);
  }, [flush]);

  const save = useCallback((edits: Edits) => {
    setQueue(mergeEdits(queue.current, edits));
    schedule();
  }, [schedule, setQueue]);

  const commit = useCallback((edits: Edits) => enqueue(async () => {
    // An older queued edit of the same thing — one that failed and waits for
    // Retry — must not go out after this and undo it: a page just protected
    // would turn public again.
    const before = queue.current;
    setQueue(withoutEdits(before, edits));
    try {
      await send(edits);
    } catch (error) {
      setQueue(before && queue.current ? mergeEdits(before, queue.current) : before ?? queue.current);
      setStatus({ state: 'idle' });
      throw error;
    } finally {
      if (queue.current) schedule();
    }
  }), [enqueue, schedule, send, setQueue]);

  const hasUnsaved = queued !== null || sending !== null;

  useEffect(() => {
    if (!hasUnsaved) return;
    // Closing the tab: try to send, and let the browser ask while we do.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      void flush();
      event.preventDefault();
    };
    const onHidden = () => { if (document.visibilityState === 'hidden') void flush(); };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [hasUnsaved, flush]);

  const profile = useMemo(() => {
    if (!server) return null;
    const pending = sending && queued ? mergeEdits(sending, queued) : sending ?? queued;
    return applyEdits(server, pending);
  }, [server, sending, queued]);

  return { profile, status, hasUnsaved, save, commit, flush };
}
