import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Empty states always give a reason and exactly one way out — never a shrug. */
export function EmptyState({ icon = 'inbox', title, reason, action }: {
  icon?: IconName;
  title: string;
  reason: string;
  action?: ReactNode;
}) {
  return (
    <div className="pv-state" role="status">
      <span className="pv-state-icon"><Icon name={icon} size="lg" /></span>
      <h3 className="pv-h3">{title}</h3>
      <p className="pv-small">{reason}</p>
      {action}
    </div>
  );
}
