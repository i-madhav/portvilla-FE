import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { SelectField } from '@shared-components/ui';
import { useMediaQuery } from '@app/hooks/useMediaQuery';

export interface SubNavItem {
  to: string;
  label: string;
  /** How many entries the page holds; omitted where counting means nothing. */
  count?: number;
  /** Something the agent needs is missing here. */
  needsAttention?: boolean;
}

/**
 * A workspace with its own pages: the list on the left, the page beside it.
 * Under 1024px the list is a select — a scrolling strip hid the sections past
 * the edge, and nothing said they were there.
 */
export function SubNavLayout({ label, items, children }: { label: string; items: SubNavItem[]; children: ReactNode }) {
  const wide = useMediaQuery('(min-width: 1024px)');
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <div className="pv-subnav-layout">
      {wide ? (
        <nav className="pv-subnav" aria-label={label}>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="pv-subnav-item pv-focusable"
              aria-label={`${item.label}${item.count !== undefined ? `, ${item.count}` : ''}${item.needsAttention ? ', needs attention' : ''}`}
            >
              <span className="pv-truncate">{item.label}</span>
              {item.needsAttention ? <span className="pv-subnav-dot" aria-hidden="true" /> : null}
              {item.count !== undefined ? <span className="pv-subnav-count" aria-hidden="true">{item.count}</span> : null}
            </NavLink>
          ))}
        </nav>
      ) : (
        <div className="pv-subnav-select">
          <SelectField
            label={label}
            hideLabel
            value={pathname}
            options={items.map((item) => ({
              value: item.to,
              label: `${item.label}${item.count !== undefined ? ` (${item.count})` : ''}${item.needsAttention ? ' · needs attention' : ''}`,
            }))}
            onChange={(to) => navigate(to)}
          />
        </div>
      )}
      <div className="pv-subnav-page">{children}</div>
    </div>
  );
}
