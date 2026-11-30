import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Brand, Icon, type IconName } from '@shared-components/ui';
import { MarkImage } from './MarkImage';

export interface RailItem {
  to: string;
  label: string;
  description: string;
  icon: IconName;
  /** Items needing attention; omitted when there is nothing to count. */
  count?: number;
}

export interface RailAccount {
  name: string;
  handle: string;
  image: string | null;
  /** The visitor view, opened in a new tab. */
  url: string;
  isLive: boolean;
}

interface RailProps {
  items: RailItem[];
  expanded: boolean;
  onToggle: () => void;
  account: RailAccount;
  onLogout: () => void;
}

interface MarkerRect {
  y: number;
  height: number;
}

/**
 * The collapsible sidebar, sitting directly on the ground.
 *
 * The collapse is a real layout change on `.pv-frame`, not a transform. The
 * active state is one element that slides between items, measured from the
 * link that carries `aria-current` rather than computed from an index, so it
 * stays correct if an item is added or changes height. Every control carries
 * its whole accessible name — including the count — because the copy is
 * hidden while collapsed.
 */
export function Rail({ items, expanded, onToggle, account, onLogout }: RailProps) {
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement | null>(null);
  const [marker, setMarker] = useState<MarkerRect | null>(null);
  // The first placement must not animate, or the marker slides in from the top
  // of the rail on load.
  const [armed, setArmed] = useState(false);

  const measure = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active) {
      setMarker(null);
      return;
    }
    setMarker({ y: active.offsetTop, height: active.offsetHeight });
  }, []);

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, pathname]);

  useLayoutEffect(() => {
    const id = window.requestAnimationFrame(() => setArmed(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const initial = (account.name || account.handle || '?').charAt(0).toUpperCase();
  const status = account.isLive ? 'Agent is live' : 'Agent is private';
  const statusDetail = account.isLive ? 'Visitors can talk to it now' : 'Only you can open the link';

  return (
    <aside className="pv-rail" aria-label="Dashboard" data-ground="ink">
      <div className="pv-rail-head">
        <Brand compact={!expanded} />
      </div>

      <nav className="pv-nav" id="pv-rail-nav" aria-label="Workspaces" ref={navRef}>
        {/* Decorative: the accessible active state is `aria-current` on the
            link itself, which this only draws. */}
        {marker ? (
          <span
            className="pv-nav-marker"
            data-armed={armed ? 'true' : 'false'}
            aria-hidden="true"
            style={{ transform: `translate3d(0, ${marker.y}px, 0)`, height: marker.height }}
          />
        ) : null}

        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="pv-nav-item pv-focusable"
            data-attention={item.count ? 'true' : undefined}
            aria-label={
              item.count
                ? `${item.label} — ${item.description}, ${item.count} need attention`
                : `${item.label} — ${item.description}`
            }
            title={item.label}
          >
            <span className="pv-nav-icon" aria-hidden="true"><Icon name={item.icon} /></span>
            <span className="pv-nav-copy pv-rail-fade" aria-hidden="true">
              <span className="pv-nav-label">{item.label}</span>
              <span className="pv-nav-desc">{item.description}</span>
            </span>
            {item.count ? (
              <span className="pv-count pv-rail-fade" data-tone="live" aria-hidden="true">{item.count}</span>
            ) : null}
          </NavLink>
        ))}
      </nav>

      <div className="pv-rail-foot">
        {/* The toggle lives here rather than beside the brand so it survives the
            collapse: at 68px the head has room for the mark or a control, not
            both, and an expand affordance that disappears is no affordance. */}
        <button
          type="button"
          className="pv-nav-item pv-rail-toggle pv-focusable"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls="pv-rail-nav"
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          <span className="pv-rail-toggle-icon" aria-hidden="true"><Icon name="chevron-left" /></span>
          <span className="pv-rail-fade pv-truncate" aria-hidden="true">{expanded ? 'Collapse' : 'Expand'}</span>
        </button>

        <div className="pv-rail-status">
          <span className="pv-live-dot" data-live={account.isLive ? 'true' : 'false'} aria-hidden="true" />
          <span className="pv-rail-status-copy pv-rail-fade" aria-hidden="true">
            <span className="pv-h3 pv-truncate">{status}</span>
            <span className="pv-small pv-truncate">{statusDetail}</span>
          </span>
          <span className="pv-sr">{status}. {statusDetail}</span>
        </div>

        <a
          href={account.url}
          target="_blank"
          rel="noopener noreferrer"
          className="pv-nav-item pv-focusable"
          aria-label={`Open the visitor view for ${account.name || account.handle}`}
          title="Open visitor view"
        >
          <span className="pv-nav-icon" aria-hidden="true">
            <MarkImage src={account.image} fallback={initial} />
          </span>
          <span className="pv-nav-copy pv-rail-fade" aria-hidden="true">
            <span className="pv-nav-label pv-truncate">{account.name || 'Your profile'}</span>
            <span className="pv-nav-desc pv-mono pv-truncate">{account.handle}</span>
          </span>
          <Icon name="external" className="pv-rail-fade" />
        </a>

        <button type="button" className="pv-nav-item pv-focusable" onClick={onLogout} aria-label="Log out" title="Log out">
          <span className="pv-nav-icon" aria-hidden="true"><Icon name="log-out" /></span>
          <span className="pv-nav-copy pv-rail-fade" aria-hidden="true">
            <span className="pv-nav-label">Log out</span>
          </span>
        </button>
      </div>
    </aside>
  );
}
