import { SlideTemplate, isRenderable } from '@typings/slides';
import type { FocusKey, IncomingSlide } from '@typings/slides';
import { SlideGround } from './SlideGround';
import { SlideTransition } from './SlideTransition';
import { CapabilitiesSlide } from './templates/CapabilitiesSlide';
import { ContactSlide } from './templates/ContactSlide';
import { ContentSlide } from './templates/ContentSlide';
import { IdentitySlide } from './templates/IdentitySlide';
import { MediaSlide } from './templates/MediaSlide';
import { MetricsSlide } from './templates/MetricsSlide';
import { OfferingsSlide } from './templates/OfferingsSlide';
import { TeamSlide } from './templates/TeamSlide';
import { TestimonialsSlide } from './templates/TestimonialsSlide';
import { TimelineSlide } from './templates/TimelineSlide';
import { WorkSlide } from './templates/WorkSlide';
import { WorkStageSlide } from './templates/WorkStageSlide';
import './slides.css';

/**
 * The surface every slide renders on — the public page during a session, the
 * owner's Displays tab, the `/demo/slides` specimen. Three layers in one grid
 * cell: the generated ground, the composition, and the transition between two
 * compositions (plan §7).
 *
 * Callers pass the slide and **do not key this component by slide id**: the
 * transition host owns the key, and remounting the stage would cut the
 * outgoing slide off before it could leave.
 *
 * **Renders nothing for a template it does not know**, and that is the whole
 * point of routing on `template` rather than on a command type. The backend
 * can ship a template to the agent before this app redeploys; the visitor then
 * hears about it without seeing it, which is a far better failure than a blank
 * card or a thrown error in the middle of a conversation.
 *
 * `focusKey` is what the agent is pointing at on this slide (plan §15); hosts
 * without an agent — the Displays tab, the specimen's plain walk — omit it.
 */
export function SlideStage({ slide, focusKey = null }: { slide: IncomingSlide; focusKey?: FocusKey | null }) {
  if (!isRenderable(slide)) {
    console.warn('[slides] no renderer for template %o — showing nothing', slide.template);
    return null;
  }

  return (
    <div className="pv-slide-stage">
      <SlideGround seed={slide.slideId} />
      <SlideTransition slide={slide} focusKey={focusKey} render={renderSlide} />
    </div>
  );
}

/**
 * Routes one slide to its template. Unknown templates never reach here.
 * Lighting a focused element is the layer's job (`useSlideFocus`); only a
 * template that must *re-compose* for a focus — the work slide bringing a
 * screenshot forward for a hotspot — takes the key itself.
 */
function renderSlide(slide: IncomingSlide, focusKey: FocusKey | null) {
  if (!isRenderable(slide)) return null;

  switch (slide.template) {
    case SlideTemplate.Identity:
      return <IdentitySlide payload={slide.payload} />;
    case SlideTemplate.Work:
      return <WorkSlide payload={slide.payload} focusKey={focusKey} />;
    case SlideTemplate.WorkStage:
      return <WorkStageSlide payload={slide.payload} />;
    case SlideTemplate.Capabilities:
      return <CapabilitiesSlide payload={slide.payload} />;
    case SlideTemplate.Timeline:
      return <TimelineSlide payload={slide.payload} />;
    case SlideTemplate.Contact:
      return <ContactSlide payload={slide.payload} />;
    case SlideTemplate.Offerings:
      return <OfferingsSlide payload={slide.payload} />;
    case SlideTemplate.Metrics:
      return <MetricsSlide payload={slide.payload} />;
    case SlideTemplate.Testimonials:
      return <TestimonialsSlide payload={slide.payload} />;
    case SlideTemplate.Team:
      return <TeamSlide payload={slide.payload} />;
    case SlideTemplate.Content:
      return <ContentSlide payload={slide.payload} />;
    case SlideTemplate.Media:
      return <MediaSlide payload={slide.payload} />;
  }
}
