import type { ReactNode } from 'react';
import { Brand } from './Brand';

export type SplitShellWidth = 'auth' | 'form' | 'wide';

interface SplitShellProps {
  /** What the ink panel says beside the work. Shown at ≥1024px only. */
  aside: ReactNode;
  /** The working column: a form, a step, a review. */
  children: ReactNode;
  /** How wide the working column may grow. */
  width?: SplitShellWidth;
  /** Names the landmark for assistive tech ("Account", "Agent setup"). */
  label: string;
}

/**
 * The full-screen shell for flows a person works through before the dashboard
 * exists for them — sign-in and setup. An ink panel holds the brand and the
 * context (why, and how far along); the paper side holds the one thing to do.
 *
 * Below 1024px the panel drops out and its brand moves above the column: a
 * phone has no room for context beside a form, and the form is the task.
 */
export function SplitShell({ aside, children, width = 'form', label }: SplitShellProps) {
  return (
    <div className="pv-split" data-width={width}>
      <aside className="pv-split-aside" data-ground="ink">
        <span className="pv-split-field" data-field="a" aria-hidden="true" />
        <span className="pv-split-field" data-field="b" aria-hidden="true" />
        <Brand />
        <div className="pv-split-aside-body">{aside}</div>
      </aside>
      <main className="pv-split-main" aria-label={label}>
        <div className="pv-split-brand"><Brand /></div>
        <div className="pv-split-body">{children}</div>
      </main>
    </div>
  );
}
