import type { ComponentType } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import type { ProfileSection } from '@typings/profileApi';
import { ROUTES } from '@routes/index';
import { KnowledgeFrame } from '../components/KnowledgeFrame';
import { useDashboard } from '../lib/context';
import { MOVED_SECTIONS, sectionsFor } from '../lib/knowledgeSections';
import { CapabilitiesSection } from '../sections/CapabilitiesSection';
import { ContentSection } from '../sections/ContentSection';
import { IdentitySection } from '../sections/IdentitySection';
import { ImportSection } from '../sections/import/ImportSection';
import { MediaSection } from '../sections/MediaSection';
import { MetricsSection } from '../sections/MetricsSection';
import { OfferingsSection } from '../sections/OfferingsSection';
import { PreviewSection } from '../sections/PreviewSection';
import { SocialSection } from '../sections/SocialSection';
import { TeamSection } from '../sections/TeamSection';
import { TestimonialsSection } from '../sections/TestimonialsSection';
import { TimelineSection } from '../sections/TimelineSection';
import { WorksSection } from '../sections/WorksSection';

const PAGES: Record<ProfileSection, ComponentType> = {
  identity: IdentitySection,
  capabilities: CapabilitiesSection,
  timeline: TimelineSection,
  works: WorksSection,
  social: SocialSection,
  offerings: OfferingsSection,
  metrics: MetricsSection,
  testimonials: TestimonialsSection,
  team: TeamSection,
  content: ContentSection,
  media: MediaSection,
};

/** One page of the Knowledge workspace. */
export function KnowledgeView() {
  const { profile } = useDashboard();
  const { section: id = '' } = useParams();

  if (id === 'import') return <div className="pv-view"><ImportSection /></div>;
  if (id === 'preview') return <div className="pv-view"><PreviewSection /></div>;

  const section = sectionsFor(profile).find((item) => item === id);
  // Absolute: relative navigation resolves against the route, not the URL.
  if (!section) return <Navigate to={Object.hasOwn(MOVED_SECTIONS, id) ? `${ROUTES.KNOWLEDGE}/${MOVED_SECTIONS[id]}` : ROUTES.KNOWLEDGE} replace />;

  const Page = PAGES[section];
  return (
    <KnowledgeFrame section={section}>
      {/* Keyed: a panel left open in one section must not carry over to the next. */}
      <Page key={section} />
    </KnowledgeFrame>
  );
}
