import { ROUTES } from '@routes/index';
import type { RailItem } from '../components/Rail';
import type { Completeness } from '../hooks/useProfileCompleteness';

/**
 * The rail's three workspaces. The knowledge count is the number of unfinished
 * completeness items, so the badge, the setup checklist and the section
 * markers all count the same things.
 */
export function buildNavItems(completeness: Completeness): RailItem[] {
  const incomplete = completeness.total - completeness.done;
  return [
    { to: ROUTES.OVERVIEW, label: 'Overview', description: 'Agent & activity', icon: 'activity' },
    {
      to: ROUTES.KNOWLEDGE,
      label: 'Knowledge',
      description: 'What the agent knows',
      icon: 'library',
      count: incomplete || undefined,
    },
    { to: ROUTES.CONFIGURATION, label: 'Configuration', description: 'Access, voice & model', icon: 'settings' },
  ];
}
