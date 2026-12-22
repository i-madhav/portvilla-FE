import { Button, Icon, IconButton, type IconName } from '@shared-components/ui';
import { useToast, type Toast } from './toast';

const ICON: Record<Toast['type'], IconName> = { success: 'check', error: 'alert', info: 'spark' };

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  return (
    <div role={toast.type === 'error' ? 'alert' : 'status'} className="pv-toast" data-type={toast.type} data-ground="ink">
      <Icon name={ICON[toast.type]} />
      <span className="pv-toast-copy">
        <span className="pv-truncate">{toast.title}</span>
        {toast.message ? <small className="pv-truncate">{toast.message}</small> : null}
      </span>
      {toast.action ? (
        <Button
          size="sm"
          onClick={() => {
            toast.action?.onAction();
            onDismiss();
          }}
        >
          {toast.action.label}
        </Button>
      ) : null}
      <IconButton label="Dismiss notification" name="close" size="sm" onClick={onDismiss} />
    </div>
  );
}

/** Confirmations and failures, announced politely, bottom centre, self-clearing. */
export function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div className="pv-toasts">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => dismissToast(toast.id)} />
      ))}
    </div>
  );
}
