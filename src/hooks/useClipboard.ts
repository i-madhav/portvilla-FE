import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Copy a string and report success for a moment.
 *
 * `writeText` rejects without a secure context or permission. The fallback is a
 * prompt holding the text so the user can still copy it by hand — silently
 * doing nothing would read as a broken button.
 */
export function useClipboard(resetAfterMs = 1800) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = useCallback(async (text: string, promptLabel = 'Copy:') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), resetAfterMs);
    } catch {
      window.prompt(promptLabel, text);
    }
  }, [resetAfterMs]);

  return { copied, copy };
}
