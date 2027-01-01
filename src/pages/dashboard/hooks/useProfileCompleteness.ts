import { useMemo } from 'react';
import type { ProfileDataResponseDto } from '@typings/profileApi';
import { knowledgeChecks, type KnowledgeCheck } from '../lib/knowledgeChecks';

export interface Completeness {
  /** The essentials only: what an agent sounds empty without. */
  items: KnowledgeCheck[];
  done: number;
  total: number;
  /** It has a name and next to nothing else, so it is too early to hand the link out. */
  knowsLittle: boolean;
}

const EMPTY: Completeness = { items: [], done: 0, total: 0, knowsLittle: false };

/** How far setup is: the essentials, and how many are in place. */
export function useProfileCompleteness(profile: ProfileDataResponseDto | null): Completeness {
  return useMemo(() => {
    if (!profile) return EMPTY;
    const items = knowledgeChecks(profile).filter((check) => check.essential);
    const done = items.filter((item) => item.done).length;
    return { items, done, total: items.length, knowsLittle: done <= 1 };
  }, [profile]);
}
