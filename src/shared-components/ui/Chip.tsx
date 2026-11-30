import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type ChipTone = 'default' | 'accent' | 'live' | 'muted';

export interface ChipProps {
  icon?: IconName;
  tone?: ChipTone;
  children: ReactNode;
  /** Trailing control, e.g. a remove button in a chip input. */
  action?: ReactNode;
  title?: string;
}

export function Chip({ icon, tone = 'default', children, action, title }: ChipProps) {
  return (
    <span className="pv-chip" data-tone={tone} title={title}>
      <ChipContent icon={icon}>{children}</ChipContent>
      {action}
    </span>
  );
}

export interface ChipAnchorProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> {
  icon?: IconName;
  children: ReactNode;
}

/**
 * A chip that navigates — a small link where a button would outweigh the
 * content around it (a person's profiles on a team slide). Always the default
 * tone: a link is not a status.
 */
export function ChipAnchor({ icon, children, ...rest }: ChipAnchorProps) {
  return (
    <a className="pv-chip pv-focusable" data-tone="default" {...rest}>
      <ChipContent icon={icon}>{children}</ChipContent>
    </a>
  );
}

function ChipContent({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <>
      {icon ? <Icon name={icon} size="sm" /> : null}
      <span className="pv-truncate">{children}</span>
    </>
  );
}
