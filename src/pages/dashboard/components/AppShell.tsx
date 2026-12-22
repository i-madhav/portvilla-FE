import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { ButtonAnchor, IconButton } from '@shared-components/ui';
import { useDialog } from '@app/hooks/useDialog';
import { useMediaQuery } from '@app/hooks/useMediaQuery';
import { TopbarSlotContext } from '../lib/topbar';
import { Sidebar, type NavItem, type ShellAccount } from './Sidebar';

const NARROW = '(max-width: 1023px)';

interface AppShellProps {
  items: NavItem[];
  account: ShellAccount | null;
  onLogout: () => void;
  /** Marks the content region busy while the routed view waits for data. */
  busy?: boolean;
  /** Beside the title: what became of the last edit. */
  status?: ReactNode;
  children: ReactNode;
}

/**
 * The owner's app frame (UI v2 Phase 1): an ink sidebar, a 56px top bar with
 * the workspace title, and the scrolling content. It owns the app density:
 * the attribute sits on the frame for the first paint and on <body> while
 * mounted, so drawers, modals and toasts portalled there are dense too.
 */
export function AppShell({ items, account, onLogout, busy = false, status, children }: AppShellProps) {
  const { pathname } = useLocation();
  const narrow = useMediaQuery(NARROW);
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const drawer = narrow && open;
  const dialogRef = useDialog(drawer, close);

  useEffect(() => {
    document.body.dataset.density = 'app';
    return () => { delete document.body.dataset.density; };
  }, []);

  // A route change or growing past the breakpoint ends the drawer.
  useEffect(close, [pathname, narrow, close]);

  const title = items.find((item) => matchPath({ path: item.to, end: false }, pathname))?.label ?? '';

  return (
    <div className="pv-app" data-density="app">
      <Sidebar
        items={items}
        account={account}
        onLogout={onLogout}
        open={drawer}
        dialog={drawer ? { ref: dialogRef, onClose: close } : undefined}
      />
      {drawer ? <div className="pv-scrim pv-sidebar-scrim" onClick={close} /> : null}

      <div className="pv-app-main">
        <header className="pv-topbar">
          <IconButton className="pv-topbar-menu" label="Open navigation" name="menu" onClick={() => setOpen(true)} />
          <h1 className="pv-topbar-title pv-truncate">{title}</h1>
          {status}
          <span className="pv-spacer" />
          <div className="pv-topbar-actions" ref={setSlot} />
          {account ? (
            <ButtonAnchor size="sm" iconEnd="external" href={account.url} target="_blank" rel="noopener noreferrer">
              View page
            </ButtonAnchor>
          ) : null}
        </header>
        {/* The only scroll region: the sidebar and top bar never move. */}
        <main className="pv-app-content" id="pv-content" tabIndex={-1} aria-busy={busy || undefined}>
          <TopbarSlotContext.Provider value={slot}>{children}</TopbarSlotContext.Provider>
        </main>
      </div>
    </div>
  );
}
