import { useMemo } from 'react';
import type { ProfileDataResponseDto } from '@typings/profileApi';
import { knowledgeChecks, type KnowledgeCheck } from '../lib/knowledgeChecks';

export interface Completeness {
  /** The essentials only: what an agent sounds empty without. */
  items: KnowledgeCheck[];
  done: number;
  total: number;
}

const EMPTY: Completeness = { items: [], done: 0, total: 0 };

/** How far setup is: the essentials, and how many are in place. */
export function useProfileCompleteness(profile: ProfileDataResponseDto | null): Completeness {
  return useMemo(() => {
    if (!profile) return EMPTY;
    const items = knowledgeChecks(profile).filter((check) => check.essential);
    return { items, done: items.filter((item) => item.done).length, total: items.length };
  }, [profile]);
}
