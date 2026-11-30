// ─── Slide catalog — the agent's on-screen vocabulary ────────────────────────
// Mirrors portvilla-BE `src/profile/domain/slide.ts`. Slides are *derived* by
// the backend from profile sections and served only to the voice worker; this
// file exists because the worker forwards them to us verbatim over the LiveKit
// data channel, payload inline.
//
// The payload travelling with every command is what keeps this from drifting:
// there is no slide catalog on the frontend to fall out of sync, only renderers
// for the templates it knows.

export const SlideTemplate = {
  Identity: 'identity',
  Work: 'work',
  WorkStage: 'work_stage',
  Capabilities: 'capabilities',
  Timeline: 'timeline',
  Contact: 'contact',
  Offerings: 'offerings',
  Metrics: 'metrics',
  Testimonials: 'testimonials',
  Team: 'team',
  Content: 'content',
  /** Since 2026-09-26: the image entries of `media[]`, once uploads existed. */
  Media: 'media',
} as const;

export type SlideTemplate = (typeof SlideTemplate)[keyof typeof SlideTemplate];

export type WorkStatus = 'active' | 'completed' | 'in-progress' | 'archived';

export interface IdentitySlidePayload {
  entityType: string;
  name: string;
  tagline: string | null;
  bio: string | null;
  about: string | null;
  primaryImage: string | null;
  coverImage: string | null;
  location: string | null;
  foundedOrBorn: string | null;
  industry: string | null;
  availability: string | null;
}

/**
 * A hotspot as a visitor's screen gets it: geometry and a label to draw, never
 * the owner's note — that is the agent's line, not the screen's (plan §15).
 */
export interface SlideHotspot {
  key: string;
  label: string;
  /** Percentages of the image's own box. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SlideScreenshot {
  /** Null for a screenshot saved before keys existed: it renders, but can't be focused. */
  key: string | null;
  url: string;
  caption: string | null;
  hotspots: SlideHotspot[];
}

export interface WorkSlidePayload {
  key: string;
  type: string;
  name: string;
  tagline: string | null;
  description: string;
  url: string | null;
  repoUrl: string | null;
  coverImage: string | null;
  screenshots: SlideScreenshot[];
  technologies: string[];
  tags: string[];
  status: WorkStatus;
  highlights: string[];
  featured: boolean;
  codeSnippets: { language: string; code: string; description: string | null }[];
  date: string | null;
  /** How many stage slides follow this one in the agent's catalog. */
  stageCount: number;
}

export interface WorkStageSlidePayload {
  key: string;
  workKey: string;
  workName: string;
  label: string;
  status: WorkStatus;
  date: string | null;
  endDate: string | null;
  highlights: string[];
  /** 1-based position in the arc, and its length. */
  position: number;
  total: number;
}

export interface CapabilitiesSlidePayload {
  items: {
    key: string;
    name: string;
    description: string | null;
    icon: string | null;
    category: string | null;
    proficiency: string | null;
    yearsOfExperience: number | null;
  }[];
}

export interface TimelineSlidePayload {
  items: {
    key: string;
    category: string;
    date: string;
    endDate: string | null;
    label: string;
    organization: string | null;
    organizationLogoUrl: string | null;
    description: string | null;
    highlight: boolean;
    url: string | null;
  }[];
}

export interface ContactSlidePayload {
  links: { platform: string; url: string; label: string | null }[];
  calendarUrl: string | null;
}

export interface OfferingsSlidePayload {
  items: {
    key: string;
    name: string;
    description: string;
    icon: string | null;
    price: string | null;
    features: string[];
    highlighted: boolean;
    tags: string[];
    cta: { label: string; url: string } | null;
  }[];
}

export interface MetricsSlidePayload {
  items: {
    key: string;
    /** As written by the owner — "10M+", "99.9%" — never a number to format. */
    value: string;
    label: string;
    description: string | null;
    icon: string | null;
    category: string | null;
  }[];
}

export interface TestimonialsSlidePayload {
  items: {
    key: string;
    text: string;
    author: string;
    role: string | null;
    organization: string | null;
    avatarUrl: string | null;
    relationship: string;
    featured: boolean;
  }[];
}

export interface TeamSlidePayload {
  items: {
    key: string;
    name: string;
    role: string;
    bio: string | null;
    avatarUrl: string | null;
    links: { platform: string; url: string }[];
  }[];
}

export interface ContentSlidePayload {
  items: {
    key: string;
    type: string;
    title: string;
    url: string;
    description: string | null;
    thumbnailUrl: string | null;
    date: string | null;
    tags: string[];
    featured: boolean;
  }[];
}

export interface MediaSlidePayload {
  /** Images only — the backend does not project `video` entries. */
  items: {
    key: string;
    url: string;
    caption: string | null;
    category: string | null;
  }[];
}

/**
 * One slide as it arrives on the wire.
 *
 * Discriminated on `template`, so a renderer that narrows on it gets its own
 * payload type with no cast. `talkTrack` is deliberately absent — the spoken
 * line is the agent's script and never reaches the screen.
 */
export type Slide =
  | { slideId: string; template: typeof SlideTemplate.Identity; title: string; payload: IdentitySlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Work; title: string; payload: WorkSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.WorkStage; title: string; payload: WorkStageSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Capabilities; title: string; payload: CapabilitiesSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Timeline; title: string; payload: TimelineSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Contact; title: string; payload: ContactSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Offerings; title: string; payload: OfferingsSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Metrics; title: string; payload: MetricsSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Testimonials; title: string; payload: TestimonialsSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Team; title: string; payload: TeamSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Content; title: string; payload: ContentSlidePayload }
  | { slideId: string; template: typeof SlideTemplate.Media; title: string; payload: MediaSlidePayload };

/**
 * A focus key names one thing on a slide the agent can point at: a capability
 * or timeline item key, a screenshot key, or `screenshotKey.hotspotKey` for a
 * region on a screenshot. The worker validates it against the slide's focus
 * menu before it is sent; the stage lights whatever element carries it as
 * `data-focus-key`, and ignores a key nothing carries.
 */
export type FocusKey = string;

/** The separator in a hotspot's focus key. The API's keys never contain it. */
const HOTSPOT_KEY_SEPARATOR = '.';

export function hotspotFocusKey(screenshotKey: string, hotspotKey: string): FocusKey {
  return `${screenshotKey}${HOTSPOT_KEY_SEPARATOR}${hotspotKey}`;
}

/**
 * A slide before we know whether we can render it.
 *
 * The backend may add a template (feature sub-lifecycles are already sketched)
 * before this app redeploys, so an unknown one has to be *representable* rather
 * than a parse failure — `SlideStage` renders nothing and the voice carries on.
 */
export interface UnknownSlide {
  slideId: string;
  template: string;
  title: string;
  payload: unknown;
}

export type IncomingSlide = Slide | UnknownSlide;

const KNOWN_TEMPLATES: ReadonlySet<string> = new Set(Object.values(SlideTemplate));

export function isRenderable(slide: IncomingSlide): slide is Slide {
  return KNOWN_TEMPLATES.has(slide.template);
}
