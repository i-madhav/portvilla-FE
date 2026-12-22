import { useId, useState, type Ref } from 'react';
import { Link, NavLink, matchPath, useLocation } from 'react-router-dom';
import { cx } from '@app/lib/ui/cx';
import { Brand, Button, Icon, IconButton, Skeleton, type IconName } from '@shared-components/ui';
import type { ProfileVisibility } from '@typings/profileApi';
import { useClipboard } from '@app/hooks/useClipboard';
import { MarkImage } from './MarkImage';

/** One page of a workspace. */
export interface NavChild {
  to: string;
  label: string;
  /** How many entries the page holds; omitted where counting means nothing. */
  count?: number;
  /** Something the agent needs is missing here. */
  needsAttention?: boolean;
  /** The first of a run that belongs together: set apart by space. */
  startsGroup?: boolean;
}

export interface NavItem {
  /** Absolute path: the top bar matches it against the location for its title. */
  to: string;
  label: string;
  icon: IconName;
  /** Items needing attention; omitted when there is nothing to count. */
  count?: number;
  /** The workspace's own pages, listed under it. */
  children?: NavChild[];
}

export interface ShellAccount {
  name: string;
  handle: string;
  image: string | null;
  /** The visitor view, opened in a new tab. */
  url: string;
  visibility: ProfileVisibility;
  /** Where visibility is changed; the status line links there. */
  accessPath: string;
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
 * The owner's ink sidebar (UI v2 board B): brand, the workspaces with
 * their pages, and a footer with the agent's status, its link and the account.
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
        {items.map((item) => <Workspace key={item.to} item={item} />)}
      </nav>

      <div className="pv-side-foot">
        {account ? <AccountFooter account={account} onLogout={onLogout} /> : <Skeleton height={96} />}
      </div>
    </div>
  );
}

/**
 * A workspace and, under it, its pages. The one the owner is in is open; the
 * chevron opens or closes any of them without leaving the page.
 */
function Workspace({ item }: { item: NavItem }) {
  const { pathname } = useLocation();
  const inside = matchPath({ path: item.to, end: false }, pathname) !== null;
  /** What the chevron last said; null follows the page. */
  const [toggled, setToggled] = useState<boolean | null>(null);
  const listId = useId();
  const open = Boolean(item.children) && (toggled ?? inside);

  return (
    <div className="pv-side-workspace">
      <div className="pv-side-row" data-inside={inside}>
        <NavLink
          to={item.to}
          end={Boolean(item.children)}
          className="pv-side-item pv-focusable"
          aria-label={item.count ? `${item.label}, ${item.count} need attention` : undefined}
          onClick={() => setToggled(null)}
        >
          <Icon name={item.icon} />
          <span className="pv-truncate">{item.label}</span>
          {item.count ? <span className="pv-side-count" aria-hidden="true">{item.count}</span> : null}
        </NavLink>
        {item.children ? (
          <IconButton
            className="pv-side-toggle"
            label={`${open ? 'Hide' : 'Show'} ${item.label} pages`}
            name={open ? 'chevron-down' : 'chevron-right'}
            size="sm"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            onClick={() => setToggled(!open)}
          />
        ) : null}
      </div>
      {open ? (
        <ul className="pv-side-pages" id={listId}>
          {item.children?.map((page) => (
            <li key={page.to} className={cx(page.startsGroup && 'pv-side-group')}>
              <NavLink
                to={page.to}
                className="pv-side-page pv-focusable"
                aria-label={`${page.label}${page.count !== undefined ? `, ${page.count}` : ''}${page.needsAttention ? ', needs attention' : ''}`}
              >
                <span className="pv-truncate">{page.label}</span>
                {page.needsAttention ? <span className="pv-side-dot" aria-hidden="true" /> : null}
                {page.count !== undefined ? <span className="pv-side-held" aria-hidden="true">{page.count}</span> : null}
              </NavLink>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const STATUS: Record<ProfileVisibility, string> = {
  public: 'Agent is live',
  protected: 'Password on, calls off',
  private: 'Page is private',
};

function AccountFooter({ account, onLogout }: { account: ShellAccount; onLogout: () => void }) {
  const { copied, copy } = useClipboard();
  const initial = (account.name || account.handle || '?').charAt(0).toUpperCase();

  return (
    <>
      <Link className="pv-side-status pv-focusable" to={account.accessPath} title="Change who can open it">
        <span className="pv-status-dot" data-live={account.visibility === 'public' ? 'true' : 'false'} aria-hidden="true" />
        <span className="pv-truncate">{STATUS[account.visibility]}</span>
      </Link>
      {/* A private page opens for nobody, so there is no link worth handing out. */}
      {account.visibility !== 'private' ? (
        <Button size="sm" icon={copied ? 'check' : 'copy'} onClick={() => void copy(account.url, 'Copy your agent link:')}>
          {copied ? 'Link copied' : 'Copy link'}
        </Button>
      ) : null}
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
