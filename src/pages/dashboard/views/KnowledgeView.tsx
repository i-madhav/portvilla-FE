import { Navigate, useParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { Notice } from '@shared-components/ui';
import { entityCopy } from '@app/lib/profile/entityCopy';

import { useDashboard } from '../lib/context';
import {
  DEFAULT_KNOWLEDGE_SECTION,
  isKnowledgeSectionId,
  knowledgeSections,
  visibleExtraSections,
} from '../lib/knowledgeSections';
import { DisplayPreviews } from '../components/DisplayPreviews';
import { KnowledgeSectionNav } from '../components/KnowledgeSectionNav';
import { PageHead } from '../components/PageHead';
import { IdentitySection } from '../sections/IdentitySection';
import { CapabilitiesSection } from '../sections/CapabilitiesSection';
import { TimelineSection } from '../sections/TimelineSection';
import { WorksSection } from '../sections/WorksSection';
import { SocialSection } from '../sections/SocialSection';
import { ExtraSections } from '../sections/ExtraSections';

/**
 * One knowledge section at a time. The URL says which one, so a section can be
 * linked and the Back button works; the tab strip is the only in-page
 * navigation, and it marks the sections the setup checklist still wants.
 */
export function KnowledgeView() {
  const { profile, completeness, save, jumpToKnowledge } = useDashboard();
  const { section } = useParams();

  if (!isKnowledgeSectionId(section)) {
    // Absolute: relative navigation resolves against the route, not the URL,
    // so `..` from `knowledge/:section` would land on /dashboard.
    return <Navigate to={`${ROUTES.KNOWLEDGE}/${DEFAULT_KNOWLEDGE_SECTION}`} replace />;
  }

  const entityType = profile.identity.entityType;
  const copy = entityCopy(entityType);
  const sections = knowledgeSections(profile, completeness);
  const current = sections.find((item) => item.id === section)!;
  const facts = profile.capabilities.length + profile.timeline.length + profile.works.length
    + profile.offerings.length + profile.metrics.length + profile.testimonials.length;

  return (
    <div className="pv-view">
      <PageHead
        eyebrow="Knowledge"
        title={facts === 0 ? 'What your agent can say about you.' : `${facts} saved facts your agent can cite.`}
        lede="Anything not saved here, the agent will decline to answer rather than invent."
      />

      <section className="pv-block" aria-labelledby="pv-knowledge-section-title">
        <KnowledgeSectionNav sections={sections} />

        <div className="pv-stack">
          {/* The tab strip already names the section on screen and each card
              heads itself, so a visible title here said it a third time. It
              stays for assistive tech, which needs the section landmark named. */}
          <h2 className="pv-sr" id="pv-knowledge-section-title">{current.label}</h2>

          {section === 'identity' ? (
            <Notice>
              Showing the fields for {copy.article} {copy.noun}. Irrelevant fields stay out of the way — change
              the type in the editor if this is wrong.
            </Notice>
          ) : null}

          {section === 'identity' ? <IdentitySection profile={profile} save={save} /> : null}
          {section === 'capabilities' ? <CapabilitiesSection profile={profile} save={save} /> : null}
          {section === 'timeline' ? <TimelineSection profile={profile} save={save} /> : null}
          {section === 'works' ? <WorksSection profile={profile} save={save} /> : null}
          {section === 'more' ? <ExtraSections profile={profile} save={save} visible={visibleExtraSections(entityType)} /> : null}
          {section === 'social' ? <SocialSection profile={profile} save={save} /> : null}
          {section === 'displays' ? <DisplayPreviews profile={profile} save={save} onEditSource={jumpToKnowledge} /> : null}
        </div>
      </section>
    </div>
  );
}
