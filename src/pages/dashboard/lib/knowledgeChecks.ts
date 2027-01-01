import type { ProfileDataResponseDto, ProfileSection } from '@typings/profileApi';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { isSectionEmpty, sectionsFor } from './knowledgeSections';

// ─── What would make the agent answer better ─────────────────────────────────
// One table of checks behind the setup checklist, the sidebar's counts and the
// Knowledge pages, so none of them can disagree about what is missing.

export interface KnowledgeCheck {
  id: string;
  label: string;
  /** Why it is worth doing. */
  rationale: string;
  done: boolean;
  /** The page that fixes it. */
  target: ProfileSection;
  /** Higher wins when choosing what to do next. */
  weight: number;
  /** An agent without it sounds empty. The rest are worth doing, never nagged about. */
  essential: boolean;
}

/** "Describe 1 project", "Describe 3 projects". */
const some = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;
const lacking = <T>(items: T[], field: (item: T) => string | null): number => items.filter((item) => !field(item)?.trim()).length;

export function knowledgeChecks(profile: ProfileDataResponseDto): KnowledgeCheck[] {
  const { identity: id, social } = profile;
  const individual = id.entityType === 'individual';
  const copy = entityCopy(id.entityType);

  const essential = (check: Omit<KnowledgeCheck, 'essential'>): KnowledgeCheck => ({ ...check, essential: true });
  const extra = (check: Omit<KnowledgeCheck, 'essential'>): KnowledgeCheck => ({ ...check, essential: false });
  /** Entries that are there but thin. Says nothing until there is an entry. */
  const deepen = (target: ProfileSection, missing: number, label: string, rationale: string, weight: number) =>
    extra({ id: `${target}-detail`, target, label, rationale, weight, done: missing === 0 });
  const first = (target: 'offerings' | 'metrics' | 'testimonials' | 'team' | 'content' | 'media', label: string, rationale: string, weight: number) =>
    extra({ id: target, target, label, rationale, weight, done: !isSectionEmpty(profile, target) });

  const thin = {
    capabilities: lacking(profile.capabilities, (entry) => entry.description),
    timeline: lacking(profile.timeline, (entry) => entry.description),
    works: profile.works.filter((work) => !work.description.trim() || work.highlights.length === 0).length,
    offerings: lacking(profile.offerings, (entry) => entry.price),
    metrics: lacking(profile.metrics, (entry) => entry.description),
    team: lacking(profile.team, (entry) => entry.bio),
    content: lacking(profile.content, (entry) => entry.description),
    media: lacking(profile.media, (entry) => entry.caption),
  };

  const checks: KnowledgeCheck[] = [
    essential({ id: 'name', target: 'identity', weight: 100, done: Boolean(id.name.trim()), label: 'Add your name', rationale: 'Your representative must say clearly who it represents.' }),
    essential({ id: 'tagline', target: 'identity', weight: 70, done: Boolean(id.tagline?.trim()), label: 'Explain what you do', rationale: 'A clear one-line role gives the agent a direct opening answer.' }),
    essential({ id: 'bio', target: 'identity', weight: 85, done: Boolean(id.bio?.trim()), label: 'Write a short bio', rationale: 'Your agent leans on this to introduce you. Without it, answers stay generic.' }),
    extra({ id: 'about', target: 'identity', weight: 45, done: Boolean(id.about?.trim()), label: 'Tell the longer story in About', rationale: 'Your agent knows it from the start of a call.' }),
    essential({
      id: 'timeline', target: 'timeline', weight: 65, done: profile.timeline.length >= 1,
      label: individual ? 'Add your experience' : 'Add a dated milestone',
      rationale: individual
        ? 'Dates, roles and organizations let the agent answer career questions with specifics.'
        : 'A dated milestone gives the agent a credible story about progress over time.',
    }),
    deepen('timeline', thin.timeline, `Say what happened in ${some(thin.timeline, 'entry', 'entries')}`, 'A date alone is a short answer.', 20),
    first('team', 'Add someone from the team', 'People ask who they will be dealing with.', 35),
    deepen('team', thin.team, `Write a line about ${some(thin.team, 'person', 'people')}`, 'So your agent can introduce them.', 15),
    essential({ id: 'skills', target: 'capabilities', weight: 80, done: profile.capabilities.length >= 3, label: `Add at least 3 ${copy.capabilityPlural}`, rationale: 'These are the concrete strengths your agent can speak to.' }),
    deepen('capabilities', thin.capabilities, `Explain ${some(thin.capabilities, copy.capability, copy.capabilityPlural)}`, 'With a line on each, your agent can say what it means in practice.', 30),
    essential({ id: 'works', target: 'works', weight: 90, done: profile.works.length >= 1, label: copy.addWork, rationale: 'One concrete example lets the agent support claims with evidence.' }),
    deepen('works', thin.works, `Add what came of ${some(thin.works, 'entry', 'entries')}`, 'A description and one real outcome turn a name into a story.', 55),
    first('offerings', 'Say what you offer', 'What it costs is one of the first things visitors ask.', 50),
    deepen('offerings', thin.offerings, `Add a price to ${some(thin.offerings, 'offering')}`, 'Without one, your agent has to say it does not know.', 40),
    first('metrics', 'Add a number you are proud of', 'A real figure lets your agent back up what it says.', 42),
    deepen('metrics', thin.metrics, `Give ${some(thin.metrics, 'number')} some context`, 'Over what period, and compared with what.', 18),
    first('testimonials', 'Add something a person said', 'Someone else’s words carry further than yours.', 44),
    first('content', 'Link something you published', 'Your agent can point people to it when they want more.', 25),
    deepen('content', thin.content, `Say what ${some(thin.content, 'link')} ${thin.content === 1 ? 'covers' : 'cover'}`, 'Your agent uses it to pick what to recommend.', 12),
    first('media', 'Add an image', 'Something to show while your agent talks.', 28),
    deepen('media', thin.media, `Caption ${some(thin.media, 'image')}`, 'Your agent can only describe what you write.', 14),
    // Email and phone never reach visitors, so they do not count.
    essential({ id: 'contact', target: 'social', weight: 75, done: social.links.length > 0 || Boolean(social.calendarUrl), label: 'Add a link or booking page', rationale: 'A visitor convinced by your agent needs somewhere to go next.' }),
    extra({ id: 'booking', target: 'social', weight: 22, done: Boolean(social.calendarUrl), label: 'Add a booking link', rationale: 'It becomes the “Book a call” button on your page.' }),
  ];

  const sections = new Set(sectionsFor(profile));
  return checks.filter((check) => sections.has(check.target));
}

/** `none`: it cannot answer. `some`: it can, and more would help. `full`: every check is done. */
export type AnswerState = 'none' | 'some' | 'full';

export interface SectionCoverage {
  section: ProfileSection;
  state: AnswerState;
  /** The most useful thing to add here, or null. */
  next: KnowledgeCheck | null;
}

export function coverageOf(profile: ProfileDataResponseDto): SectionCoverage[] {
  const checks = knowledgeChecks(profile);
  return sectionsFor(profile).map((section) => {
    const [next = null] = checks.filter((check) => check.target === section && !check.done).sort((a, b) => b.weight - a.weight);
    const state = isSectionEmpty(profile, section) ? 'none' : next ? 'some' : 'full';
    return { section, state, next };
  });
}
