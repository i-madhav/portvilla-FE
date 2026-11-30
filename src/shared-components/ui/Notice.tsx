import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type NoticeTone = 'info' | 'success' | 'error';

const ICON: Record<NoticeTone, IconName> = { info: 'spark', success: 'check', error: 'alert' };

/** Inline status beside the thing it describes. Meaning is carried by the icon
 *  and the words; the tint only supports them. */
export function Notice({ tone = 'info', children, role }: {
  tone?: NoticeTone;
  children: ReactNode;
  /** `alert` for errors that just happened; `status` for the rest. */
  role?: 'status' | 'alert';
}) {
  return (
    <p className="pv-notice" data-tone={tone} role={role ?? (tone === 'error' ? 'alert' : 'status')}>
      <Icon name={ICON[tone]} size="sm" />
      <span>{children}</span>
    </p>
  );
}
