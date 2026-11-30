import type { ReactNode } from 'react';

export interface SectionHeadProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  /** `h2` for a page section, `h3` for a heading inside a panel. */
  level?: 'h2' | 'h3';
}

export function SectionHead({ id, eyebrow, title, description, action, level: Heading = 'h2' }: SectionHeadProps) {
  return (
    <div className="pv-section-head">
      <div className="pv-section-head-copy">
        {eyebrow ? <p className="pv-eyebrow">{eyebrow}</p> : null}
        <Heading className={Heading === 'h2' ? 'pv-h2' : 'pv-h3'} id={id}>{title}</Heading>
        {description ? <p className="pv-small">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
