import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { ButtonAnchor, Icon, IconButton } from '@shared-components/ui';
import { useDialog } from '@app/hooks/useDialog';
import { useMediaQuery } from '@app/hooks/useMediaQuery';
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
 * The owner's app frame (UI v2 Phase 1): an ink sidebar, a 56px top bar that
 * says which page this is, and the scrolling content. It owns the app density:
 * the attribute sits on the frame for the first paint and on <body> while
 * mounted, so drawers, modals and toasts portalled there are dense too.
 */
export function AppShell({ items, account, onLogout, busy = false, status, children }: AppShellProps) {
  const { pathname } = useLocation();
  const narrow = useMediaQuery(NARROW);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const drawer = narrow && open;
  const dialogRef = useDialog(drawer, close);

  useEffect(() => {
    document.body.dataset.density = 'app';
    return () => { delete document.body.dataset.density; };
  }, []);

  // A route change or growing past the breakpoint ends the drawer.
  useEffect(close, [pathname, narrow, close]);

  const workspace = items.find((item) => matchPath({ path: item.to, end: false }, pathname));
  const page = workspace?.children?.find((child) => matchPath(child.to, pathname));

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
          {page && workspace ? (
            <>
              <Link className="pv-topbar-crumb pv-focusable" to={workspace.to}>{workspace.label}</Link>
              <Icon name="chevron-right" size="sm" className="pv-topbar-sep" />
            </>
          ) : null}
          <h1 className="pv-topbar-title pv-truncate">{(page ?? workspace)?.label}</h1>
          {status}
          <span className="pv-spacer" />
          {account && account.visibility !== 'private' ? (
            <ButtonAnchor size="sm" iconEnd="external" href={account.url} target="_blank" rel="noopener noreferrer">
              View page
            </ButtonAnchor>
          ) : null}
        </header>
        {/* The only scroll region: the sidebar and top bar never move. */}
        <main className="pv-app-content" id="pv-content" tabIndex={-1} aria-busy={busy || undefined}>
          {children}
        </main>
      </div>
    </div>
  );
}
