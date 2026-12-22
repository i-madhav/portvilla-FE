import { ROUTES } from '@routes/index';
import type { NavItem } from '../components/Sidebar';
import type { Completeness } from '../hooks/useProfileCompleteness';

/**
 * The sidebar's workspaces — the one list the sidebar and the top bar title
 * read. The knowledge count is the number of unfinished completeness items, so
 * the badge, the setup checklist and the section markers count the same things.
 */
export function buildNavItems(completeness: Completeness): NavItem[] {
  const incomplete = completeness.total - completeness.done;
  return [
    { to: ROUTES.OVERVIEW, label: 'Overview', icon: 'activity' },
    { to: ROUTES.KNOWLEDGE, label: 'Knowledge', icon: 'library', count: incomplete || undefined },
    { to: ROUTES.AGENT, label: 'Agent', icon: 'mic' },
  ];
}
