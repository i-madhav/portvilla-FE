import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from '@app/hooks/useDialog';
import { IconButton } from './IconButton';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Portalled to `<body>` and positioned against the viewport. A drawer written
 * inline inside a scroll region would be cropped by its `overflow` ancestor and
 * scroll away with the content behind it.
 */
export function Drawer({ open, onClose, title, subtitle, children, footer }: DrawerProps) {
  const ref = useDialog(open, onClose);
  const titleId = useId();
  if (!open) return null;

  return createPortal(
    <>
      <div className="pv-scrim" onClick={onClose} />
      <div ref={ref} className="pv-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="pv-drawer-head">
          <div>
            <h2 className="pv-h2" id={titleId}>{title}</h2>
            {subtitle ? <p className="pv-small">{subtitle}</p> : null}
          </div>
          <IconButton label="Close panel" name="close" onClick={onClose} />
        </div>
        <div className="pv-drawer-body">{children}</div>
        {footer ? <div className="pv-drawer-foot">{footer}</div> : null}
      </div>
    </>,
    document.body,
  );
}
