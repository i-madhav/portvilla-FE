import type { Ref } from 'react';
import { NavLink } from 'react-router-dom';
import { Brand, Button, Icon, IconButton, Skeleton, type IconName } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { MarkImage } from './MarkImage';

export interface NavItem {
  /** Absolute path: the top bar matches it against the location for its title. */
  to: string;
  label: string;
  icon: IconName;
  /** Items needing attention; omitted when there is nothing to count. */
  count?: number;
}

export interface ShellAccount {
  name: string;
  handle: string;
  image: string | null;
  /** The visitor view, opened in a new tab. */
  url: string;
  isLive: boolean;
}

interface SidebarProps {
  items: NavItem[];
  /** `null` while the profile loads: the footer holds its shape. */
  account: ShellAccount | null;
  onLogout: () => void;
  /** Set only while the sidebar is an open drawer (<1024px). */
  dialog?: { ref: Ref<HTMLDivElement>; onClose: () => void };
  open: boolean;
}

/**
 * The owner's ink sidebar (UI v2 board B): brand, the workspaces with their
 * counts, and a footer with the agent's status, its link and the account.
 * Under 1024px the same element slides in as a drawer.
 */
export function Sidebar({ items, account, onLogout, dialog, open }: SidebarProps) {
  return (
    <div
      ref={dialog?.ref}
      className="pv-sidebar"
      data-ground="ink"
      data-open={open ? 'true' : 'false'}
      role={dialog ? 'dialog' : undefined}
      aria-modal={dialog ? true : undefined}
      aria-label={dialog ? 'Navigation' : undefined}
      tabIndex={dialog ? -1 : undefined}
    >
      <div className="pv-sidebar-head">
        <Brand />
        {dialog ? <IconButton label="Close navigation" name="close" onClick={dialog.onClose} /> : null}
      </div>

      <nav className="pv-side-nav" aria-label="Workspaces">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="pv-side-item pv-focusable"
            aria-label={item.count ? `${item.label}, ${item.count} need attention` : undefined}
          >
            <Icon name={item.icon} />
            <span className="pv-truncate">{item.label}</span>
            {item.count ? <span className="pv-side-count" aria-hidden="true">{item.count}</span> : null}
          </NavLink>
        ))}
      </nav>

      <div className="pv-side-foot">
        {account ? <AccountFooter account={account} onLogout={onLogout} /> : <Skeleton height={96} />}
      </div>
    </div>
  );
}

function AccountFooter({ account, onLogout }: { account: ShellAccount; onLogout: () => void }) {
  const { copied, copy } = useClipboard();
  const initial = (account.name || account.handle || '?').charAt(0).toUpperCase();

  return (
    <>
      <div className="pv-side-status">
        <span className="pv-status-dot" data-live={account.isLive ? 'true' : 'false'} aria-hidden="true" />
        <span className="pv-truncate">{account.isLive ? 'Agent is live' : 'Agent is private'}</span>
      </div>
      <Button
        size="sm"
        icon={copied ? 'check' : 'copy'}
        disabled={!account.isLive}
        title={account.isLive ? undefined : 'Make the agent shareable to copy its link'}
        onClick={() => void copy(account.url, 'Copy your agent link:')}
      >
        {copied ? 'Link copied' : 'Copy link'}
      </Button>
      <div className="pv-side-account">
        <a
          className="pv-side-profile pv-focusable"
          href={account.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open the visitor view for ${account.name || account.handle}`}
        >
          <span className="pv-side-avatar" aria-hidden="true"><MarkImage src={account.image} fallback={initial} /></span>
          <span className="pv-side-who" aria-hidden="true">
            <span className="pv-side-name pv-truncate">{account.name || 'Your profile'}</span>
            <span className="pv-side-handle pv-truncate">{account.handle}</span>
          </span>
        </a>
        <IconButton label="Log out" name="log-out" onClick={onLogout} />
      </div>
    </>
  );
}
