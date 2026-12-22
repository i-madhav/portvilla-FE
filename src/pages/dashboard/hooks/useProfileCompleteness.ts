import { useMemo } from 'react';
import type { ProfileDataResponseDto } from '@typings/profileApi';
import { entityCopy } from '@app/lib/profile/entityCopy';
import type { KnowledgeSectionId } from '../lib/knowledgeSections';

export interface CompletenessItem {
  id: string;
  label: string;
  /** Why this is worth doing — shown on the next action, not on every row. */
  rationale: string;
  done: boolean;
  /** Knowledge section to open when the user acts on it. */
  target: KnowledgeSectionId;
  /** Higher wins when choosing the single next action. */
  weight: number;
}

export interface Completeness {
  percent: number;
  items: CompletenessItem[];
  done: number;
  total: number;
  /** The one thing most worth doing next, or null when everything is done. */
  next: CompletenessItem | null;
}

const EMPTY: Completeness = { percent: 0, items: [], done: 0, total: 0, next: null };

/**
 * Scores how ready the agent's grounding context is, and picks the single next
 * action. Visual polish and optional content-automation credentials do not
 * count toward voice-agent readiness.
 */
export function useProfileCompleteness(profile: ProfileDataResponseDto | null): Completeness {
  return useMemo(() => {
    if (!profile) return EMPTY;

    const id = profile.identity;
    const isIndividual = id.entityType === 'individual';
    const copy = entityCopy(id.entityType);

    const items: CompletenessItem[] = [
      {
        id: 'name',
        label: 'Add your name',
        rationale: 'Your representative must say clearly who it represents.',
        done: !!id.name?.trim(),
        target: 'identity',
        weight: 100,
      },
      {
        id: 'tagline',
        label: 'Explain what you do',
        rationale: 'A clear one-line role gives the agent a direct opening answer.',
        done: !!id.tagline?.trim(),
        target: 'identity',
        weight: 70,
      },
      {
        id: 'bio',
        label: 'Write a short bio',
        rationale: 'Your agent leans on this to introduce you. Without it, answers stay generic.',
        done: !!id.bio?.trim(),
        target: 'identity',
        weight: 85,
      },
      {
        id: 'skills',
        label: `Add at least 3 ${copy.capabilityPlural}`,
        rationale: 'These are the concrete strengths your agent can speak to.',
        done: profile.capabilities.length >= 3,
        target: 'capabilities',
        weight: 80,
      },
      {
        id: 'timeline',
        label: isIndividual ? 'Add your experience' : 'Add a dated milestone',
        rationale: isIndividual
          ? 'Dates, roles and organizations let the agent answer career questions with specifics.'
          : 'A dated milestone gives the agent a credible story about progress over time.',
        done: profile.timeline.length >= 1,
        target: 'timeline',
        weight: 65,
      },
      {
        id: 'works',
        label: copy.addWork,
        rationale: 'One concrete example lets the agent support claims with evidence.',
        done: profile.works.length >= 1,
        target: 'works',
        weight: 90,
      },
      {
        id: 'contact',
        label: 'Add a link or booking page',
        rationale: 'A visitor convinced by your agent needs somewhere to go next.',
        // Email and phone never reach visitors, so they do not count.
        done: profile.social.links.length > 0 || Boolean(profile.social.calendarUrl),
        target: 'social',
        weight: 75,
      },
    ];

    const done = items.filter((item) => item.done).length;
    const next = items.filter((item) => !item.done).sort((a, b) => b.weight - a.weight)[0] ?? null;

    return { percent: Math.round((done / items.length) * 100), items, done, total: items.length, next };
  }, [profile]);
}
