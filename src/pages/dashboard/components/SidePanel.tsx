import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Drawer, IconButton } from '@shared-components/ui';
import { useMediaQuery } from '@app/hooks/useMediaQuery';

interface SidePanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * The editor beside a list. With room for both it is a column at the
 * screen's edge and blocks nothing, so the owner can move from row to row; without, it is the
 * shared drawer. Mount it only while something is open.
 */
export function SidePanel({ title, onClose, children, footer }: SidePanelProps) {
  const beside = useMediaQuery('(min-width: 1200px)');
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);

  // Focus moves in once, on opening. Selecting another row keeps focus on the
  // row, so arrowing or clicking through a list is not interrupted.
  useEffect(() => { if (beside) ref.current?.focus({ preventScroll: true }); }, [beside]);

  if (!beside) return <Drawer open onClose={onClose} title={title} footer={footer}>{children}</Drawer>;

  return (
    <aside
      ref={ref}
      className="pv-side-panel"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
    >
      <header className="pv-side-panel-head">
        <h3 className="pv-side-panel-title pv-truncate" id={titleId}>{title}</h3>
        <IconButton label="Close panel" name="close" onClick={onClose} />
      </header>
      <div className="pv-side-panel-body">{children}</div>
      {footer ? <footer className="pv-side-panel-foot">{footer}</footer> : null}
    </aside>
  );
}
