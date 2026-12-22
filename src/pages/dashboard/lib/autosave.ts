import type { AgentStackDto, ProfileDataResponseDto, UpdateProfilePayload } from '@typings/profileApi';

// ─── Autosave, as data ───────────────────────────────────────────────────────
// An edit is a PATCH body. These functions are all the dashboard needs to
// queue edits, send them, and show the profile as it will be once they land.
// Lists are replaced whole and objects merge field by field — the same rule the
// API applies (`profile-update.mapper.ts`), so the two never disagree.

/** What the owner has changed and the server has not confirmed. No screen edits `aiSettings`. */
export type Edits = Omit<UpdateProfilePayload, 'aiSettings'>;

/** Sections the API merges field by field; it replaces the others whole. */
const MERGED_SECTIONS: ReadonlySet<string> = new Set(['identity', 'social', 'agentPersona', 'agentStack']);

function mergeStack(base: Edits['agentStack'], next: Edits['agentStack']): Edits['agentStack'] {
  const merged: Record<string, unknown> = { ...base };
  for (const [group, value] of Object.entries(next ?? {})) {
    const current = merged[group];
    merged[group] = typeof value === 'object' && value !== null && typeof current === 'object' && current !== null
      ? { ...current, ...value }
      : value;
  }
  return merged as Edits['agentStack'];
}

/** `next` wins, field by field. */
export function mergeEdits(base: Edits | null, next: Edits): Edits {
  if (!base) return next;
  const merged: Edits = { ...base, ...next };
  if (base.identity && next.identity) merged.identity = { ...base.identity, ...next.identity };
  if (base.social && next.social) merged.social = { ...base.social, ...next.social };
  if (base.agentPersona && next.agentPersona) merged.agentPersona = { ...base.agentPersona, ...next.agentPersona };
  if (base.agentStack && next.agentStack) merged.agentStack = mergeStack(base.agentStack, next.agentStack);
  return merged;
}

/** What is left of `base` once `done` replaces part of it; `null` when nothing is. */
export function withoutEdits(base: Edits | null, done: Edits): Edits | null {
  if (!base) return null;
  const left: Record<string, unknown> = { ...base };
  for (const [section, value] of Object.entries(done)) {
    const queued = left[section];
    if (!MERGED_SECTIONS.has(section) || typeof queued !== 'object' || queued === null) {
      delete left[section];
      continue;
    }
    const fields = Object.fromEntries(Object.entries(queued).filter(([field]) => !Object.hasOwn(value as object, field)));
    if (Object.keys(fields).length > 0) left[section] = fields;
    else delete left[section];
  }
  return Object.keys(left).length > 0 ? (left as Edits) : null;
}

/** True when `edits` writes to something `base` also writes to. */
export const touches = (base: Edits, edits: Edits): boolean =>
  JSON.stringify(withoutEdits(base, edits)) !== JSON.stringify(base);

/** The profile with unconfirmed edits applied: what every screen renders. */
export function applyEdits(profile: ProfileDataResponseDto, edits: Edits | null): ProfileDataResponseDto {
  if (!edits) return profile;
  const { identity, social, agentPersona, agentStack, visibility, brief, ...lists } = edits;
  return {
    ...profile,
    ...lists,
    identity: identity ? { ...profile.identity, ...identity } : profile.identity,
    social: social ? { ...profile.social, ...social } : profile.social,
    agentPersona: agentPersona ? { ...profile.agentPersona, ...agentPersona } : profile.agentPersona,
    agentStack: agentStack ? (mergeStack(profile.agentStack, agentStack) as AgentStackDto) : profile.agentStack,
    brief: brief ? { ...profile.brief, ...brief } : profile.brief,
    visibility: visibility ? visibility.visibility : profile.visibility,
  };
}

/**
 * Carries server-minted entry keys onto an edited copy that predates them. The
 * agent and the slides refer to entries by key, so sending an entry back
 * without its key makes it a different entry.
 */
export function adoptKeys<T>(edited: T, saved: unknown): T {
  if (Array.isArray(edited)) {
    // Position only identifies a row while nothing was added or removed.
    if (!Array.isArray(saved) || saved.length !== edited.length) return edited;
    // A row that moved already holds its key; it must not be given to another too.
    const held = new Set(edited.map((item) => (item as { key?: string } | null)?.key).filter(Boolean));
    return edited.map((item, index) => {
      const from = saved[index] as { key?: string } | null;
      return item?.key || !from?.key || !held.has(from.key) ? adoptKeys(item, from) : item;
    }) as T;
  }
  if (typeof edited !== 'object' || edited === null || typeof saved !== 'object' || saved === null) return edited;
  const from = saved as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(edited)) result[name] = adoptKeys(value, from[name]);
  if (!result.key && typeof from.key === 'string') result.key = from.key;
  return result as T;
}
