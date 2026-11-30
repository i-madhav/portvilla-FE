import type { ReactNode } from 'react';
import { Chip, Icon } from '@shared-components/ui';

/** The reason a list is empty, in one line. */
export function EmptyText({ children }: { children: ReactNode }) {
  return <p className="pv-small">{children}</p>;
}

export function EntryList({ children }: { children: ReactNode }) {
  return <ul className="pv-entries">{children}</ul>;
}

/** One dated or titled item in a read-only list: timeline entry, work, offering. */
export function Entry({ title, meta, description, chips, href }: {
  title: string;
  meta?: string;
  description?: string | null;
  chips?: string[];
  href?: string | null;
}) {
  return (
    <li className="pv-entry">
      <div className="pv-entry-title">
        <span className="pv-h3">{title}</span>
        {meta ? <span className="pv-small pv-tabular">{meta}</span> : null}
        {href ? (
          <a className="pv-row-open pv-focusable" href={href} target="_blank" rel="noopener noreferrer">
            Open<Icon name="external" size="sm" />
          </a>
        ) : null}
      </div>
      {description ? <p className="pv-body">{description}</p> : null}
      {chips && chips.length > 0 ? (
        <div className="pv-chips">
          {chips.map((chip, index) => <Chip key={`${chip}-${index}`}>{chip}</Chip>)}
        </div>
      ) : null}
    </li>
  );
}
