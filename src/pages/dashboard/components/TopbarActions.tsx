import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TopbarSlotContext } from '../lib/topbar';

/** A view's own actions, shown at the right of the top bar. One primary at most. */
export function TopbarActions({ children }: { children: ReactNode }) {
  const slot = useContext(TopbarSlotContext);
  return slot ? createPortal(children, slot) : null;
}
