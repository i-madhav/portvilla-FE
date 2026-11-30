import { useEffect, useState } from 'react';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import { COUNT_UP_MS } from '../lib/motion';

/** "$1,200+" → prefix "$", 1200, suffix "+", 0 decimals, grouped. */
const NUMERIC = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s;

/**
 * Counts the numeric part of an owner-written value up from zero, keeping
 * everything around it as written: "10M+" counts 0 → 10 and keeps "M+",
 * "99.9 %" keeps its one decimal and its space.
 *
 * The value is the owner's string, never re-formatted: a value with no number
 * in it ("Top 3" works; "Worldwide" does not) is returned untouched, and the
 * final frame is always the exact original string. Under reduced motion the
 * final value shows at once.
 *
 * `delayMs` holds the count at zero while the line it sits in is still waiting
 * for its turn in the entrance, so the number starts moving when it appears.
 */
export function useCountUp(value: string, durationMs: number = COUNT_UP_MS, delayMs = 0): string {
  const reduced = useReducedMotion();
  const match = NUMERIC.exec(value);
  const [progress, setProgress] = useState(reduced || !match ? 1 : 0);

  useEffect(() => {
    if (reduced || !match) {
      setProgress(1);
      return;
    }

    let frame = 0;
    const start = performance.now() + delayMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      setProgress(1 - (1 - t) ** 3); // ease-out cubic: fast start, settles into the value
      if (t < 1) frame = requestAnimationFrame(tick);
    };

    setProgress(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // `match` is derived from `value`; re-running on `value` is the intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, durationMs, delayMs, reduced]);

  if (!match || progress >= 1) return value;

  const [, prefix, digits, suffix] = match;
  const target = Number(digits.replace(/,/g, ''));
  const decimals = digits.includes('.') ? digits.split('.')[1].length : 0;
  const current = (target * progress).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: digits.includes(','),
  });

  return `${prefix}${current}${suffix}`;
}
