import { createContext, useContext } from 'react';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
  /** One way back from what just happened, e.g. Undo. Keeps the toast up longer. */
  action?: { label: string; onAction: () => void };
}

export interface ToastContextValue {
  toasts: Toast[];
  /** Returns the toast's id, for the caller that may have to take it back. */
  showToast: (toast: Omit<Toast, 'id'>) => string;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a <ToastProvider>');
  return context;
}
