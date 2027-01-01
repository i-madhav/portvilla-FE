import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from '@app/hooks/useDialog';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer: ReactNode;
  /** `alertdialog` when the user must answer before continuing. */
  role?: 'dialog' | 'alertdialog';
  /** `wide` for work done in the dialog, such as marking an image; its body scrolls. */
  size?: 'default' | 'wide';
}

export function Modal({ open, onClose, title, children, footer, role = 'dialog', size = 'default' }: ModalProps) {
  const ref = useDialog(open, onClose);
  const titleId = useId();
  if (!open) return null;

  return createPortal(
    <>
      <div className="pv-scrim" onClick={onClose} />
      <div className="pv-modal-wrap">
        <div ref={ref} className="pv-modal" data-size={size} role={role} aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
          <div className="pv-modal-body">
            <h2 className="pv-h2" id={titleId}>{title}</h2>
            {children}
          </div>
          <div className="pv-modal-foot">{footer}</div>
        </div>
      </div>
    </>,
    document.body,
  );
}
