import { useCallback, useState, type FormEvent } from 'react';
import type { UpdateProfilePayload } from '@typings/profileApi';

/**
 * The submit state machine every editor shares: ignore double submits, hold a
 * saving flag for the button, close on success, and leave failures to the
 * mutation hook's toast. It was copied into ten forms before this existed.
 *
 * `build` returns the payload to save, or `null` when the form is not ready —
 * the caller keeps its own validation, this only stops the request.
 */
export function useSectionForm(
  save: (payload: UpdateProfilePayload) => Promise<void>,
  done: () => void,
) {
  const [saving, setSaving] = useState(false);

  const submit = useCallback(
    (build: () => UpdateProfilePayload | null) => async (event: FormEvent) => {
      event.preventDefault();
      if (saving) return;
      const payload = build();
      if (!payload) return;
      setSaving(true);
      try {
        await save(payload);
        done();
      } catch {
        // The mutation hook owns the error toast.
      } finally {
        setSaving(false);
      }
    },
    [save, done, saving],
  );

  return { saving, submit };
}
