import type { ComponentType } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { SubNavLayout } from '../components/SubNav';
import { useDashboard } from '../lib/context';
import { DEFAULT_KNOWLEDGE_SECTION, MOVED_SECTIONS, knowledgeSections, type KnowledgeSectionId } from '../lib/knowledgeSections';
import { CapabilitiesSection } from '../sections/CapabilitiesSection';
import { ContentSection } from '../sections/ContentSection';
import { IdentitySection } from '../sections/IdentitySection';
import { MediaSection } from '../sections/MediaSection';
import { MetricsSection } from '../sections/MetricsSection';
import { OfferingsSection } from '../sections/OfferingsSection';
import { PreviewSection } from '../sections/PreviewSection';
import { SocialSection } from '../sections/SocialSection';
import { TeamSection } from '../sections/TeamSection';
import { TestimonialsSection } from '../sections/TestimonialsSection';
import { TimelineSection } from '../sections/TimelineSection';
import { WorksSection } from '../sections/WorksSection';

const PAGES: Record<KnowledgeSectionId, ComponentType> = {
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
  preview: PreviewSection,
};

/** Everything the agent may say, one section per page. */
export function KnowledgeView() {
  const { profile, completeness } = useDashboard();
  const { section } = useParams();
  const sections = knowledgeSections(profile, completeness);
  const current = sections.find((item) => item.id === section);

  if (!current) {
    // Absolute: relative navigation resolves against the route, not the URL.
    const target = (section && MOVED_SECTIONS[section]) ?? DEFAULT_KNOWLEDGE_SECTION;
    return <Navigate to={`${ROUTES.KNOWLEDGE}/${target}`} replace />;
  }

  const Page = PAGES[current.id];
  return (
    <SubNavLayout
      label="Knowledge sections"
      items={sections.map(({ id, ...item }) => ({ ...item, to: `${ROUTES.KNOWLEDGE}/${id}` }))}
    >
      {/* Keyed: a panel left open in one section must not carry over to the next. */}
      <Page key={current.id} />
    </SubNavLayout>
  );
}
