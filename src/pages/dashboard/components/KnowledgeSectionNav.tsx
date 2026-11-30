import { NavLink } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import type { KnowledgeSection } from '../lib/knowledgeSections';

/**
 * The section switcher. Real links, so a section can be bookmarked and
 * `aria-current` cannot drift from the URL. The attention dot is decorative:
 * the link's label carries the same information for assistive technology.
 */
export function KnowledgeSectionNav({ sections }: { sections: KnowledgeSection[] }) {
  return (
    <nav className="pv-tabs pv-section-nav" aria-label="Knowledge sections">
      {sections.map((section) => (
        <NavLink
          key={section.id}
          to={`${ROUTES.KNOWLEDGE}/${section.id}`}
          className="pv-tab pv-focusable"
          aria-label={section.needsAttention ? `${section.label}, needs attention` : section.label}
        >
          {section.label}
          {section.needsAttention ? <span className="pv-dot" aria-hidden="true" /> : null}
        </NavLink>
      ))}
    </nav>
  );
}
