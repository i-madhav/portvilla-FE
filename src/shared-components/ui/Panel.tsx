import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@app/lib/ui/cx';

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'> {
  children: ReactNode;
  className?: string;
  /** Border turns violet and the card lifts 4px on hover — nothing else. */
  interactive?: boolean;
  padded?: boolean;
  /** Landmark to render; `section` when the panel carries its own heading. */
  as?: 'div' | 'section' | 'article' | 'form';
}

/** The app's one card surface: raised paper, hairline, tinted shadow. */
export function Panel({
  children, className, interactive = false, padded = true, as: Tag = 'div', ...rest
}: PanelProps) {
  return (
    <Tag className={cx('pv-panel', padded && 'pv-panel-pad', interactive && 'pv-panel-interactive', className)} {...rest}>
      {children}
    </Tag>
  );
}

/** The spectrum hairline around an ink card. Used at most once per screen. */
export function SpectrumFrame({ children }: { children: ReactNode }) {
  return (
    <div className="pv-spectrum">
      <div className="pv-spectrum-inner">{children}</div>
    </div>
  );
}
