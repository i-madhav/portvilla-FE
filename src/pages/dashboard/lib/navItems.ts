import type { ProfileDataResponseDto } from '@typings/profileApi';
import { ROUTES } from '@routes/index';
import type { NavChild, NavItem } from '../components/Sidebar';
import type { Completeness } from '../hooks/useProfileCompleteness';
import { AGENT_PANELS } from './agentPanels';
import { entryCount, groupsFor, knowledgeLabel, type KnowledgeSectionId } from './knowledgeSections';

/**
 * The sidebar: the workspaces and, under each, its pages. The one list the
 * sidebar and the top bar title read. The knowledge count is the number of
 * unfinished essentials, so the badge, the setup checklist and the section
 * markers count the same things. `waiting` is how many questions wait for an answer.
 */
export function buildNavItems(profile: ProfileDataResponseDto | null, completeness: Completeness, waiting: number): NavItem[] {
  return [
    { to: ROUTES.OVERVIEW, label: 'Overview', icon: 'activity' },
    { to: ROUTES.CONVERSATIONS, label: 'Conversations', icon: 'messages' },
    { to: ROUTES.QUESTIONS, label: 'Questions', icon: 'inbox', count: waiting || undefined },
    {
      to: ROUTES.KNOWLEDGE,
      label: 'Knowledge',
      icon: 'library',
      count: completeness.total - completeness.done || undefined,
      children: profile ? knowledgePages(profile, completeness) : undefined,
    },
    {
      to: ROUTES.AGENT,
      label: 'Agent',
      icon: 'mic',
      children: AGENT_PANELS.map(({ id, label }) => ({ to: `${ROUTES.AGENT}/${id}`, label })),
    },
  ];
}

function knowledgePages(profile: ProfileDataResponseDto, completeness: Completeness): NavChild[] {
  const incomplete = new Set(completeness.items.filter((item) => !item.done).map((item) => item.target));
  const page = (id: KnowledgeSectionId, startsGroup: boolean): NavChild => ({
    to: `${ROUTES.KNOWLEDGE}/${id}`, label: knowledgeLabel(id, profile.identity.entityType), startsGroup,
  });
  return [
    ...groupsFor(profile).flatMap(({ sections }) => sections.map((section, index) => ({
      ...page(section, index === 0),
      count: entryCount(profile, section),
      needsAttention: incomplete.has(section),
    }))),
    page('import', true),
    page('preview', false),
  ];
}
