// ─── Formatters ──────────────────────────────────────────────────────────────
// Every number or date the interface prints goes through one of these, so two
// screens never disagree about how a duration or a day is written. They were
// previously written twice (the dashboard's activity card and the demo's mock
// module) with different output for the same input.

/** `null` means "nothing has completed yet" and prints as a dash, never as 0s. */
export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${String(seconds % 60).padStart(2, '0')}s`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function formatCompact(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}

export function formatPercent(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`;
}

/** Signed change against a prior window, e.g. "+3 vs. prior 7 days". */
export function formatDelta(delta: number, against: string): string {
  if (delta === 0) return `Same as ${against}`;
  return `${delta > 0 ? '+' : ''}${delta} vs. ${against}`;
}

/** A date-only ISO string has no zone; pin it to UTC so it does not shift a day. */
function toDate(iso: string): Date {
  return new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
}

/** "2 Sep" */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(toDate(iso));
}

/** "2024-03" → "Mar 2024". Anything else is shown as the owner wrote it. */
export function formatMonth(value: string): string {
  if (!/^\d{4}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`));
}

/** "2 Sep, 09:12" */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(toDate(iso));
}

/** "September 2" — for "last edited" lines. */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' }).format(toDate(iso));
}

/** Single-letter weekday for dense chart axes. */
export function formatWeekdayInitial(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { weekday: 'narrow', timeZone: 'UTC' }).format(toDate(iso));
}

/** "Ada Lovelace" → "AL", "portvilla" → "P". Two letters at most, for avatars and monograms. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return letters.map((word) => word.charAt(0).toUpperCase()).join('');
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Today, 16:50", "Yesterday, 19:04", "Friday, 18:50", then "18 Dec, 10:45". */
export function formatWhen(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(at)) / DAY_MS);
  const day = days === 0 ? 'Today'
    : days === 1 ? 'Yesterday'
    : days > 1 && days < 7 ? new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(at)
    : new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(at);
  return `${day}, ${new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(at)}`;
}

/** "4 minutes", "1 minute", "under a minute": a length said in a sentence. */
export function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return 'under a minute';
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}
