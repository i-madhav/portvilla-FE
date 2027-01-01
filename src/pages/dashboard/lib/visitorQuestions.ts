import type { EntityType, ProfileDataResponseDto, ProfileSection } from '@typings/profileApi';
import { formatMonth } from '@app/lib/format';
import { platformLabel } from '@app/lib/profile/options';

// ─── Knowledge, read as a conversation ───────────────────────────────────────
// A section is a question a visitor will ask. `questionFor` is that question and
// `knownFor` is what the agent has to answer it with, in the owner's own words.
// Neither claims to be what the agent will say: a model words each answer.

type Ask = (name: string) => string;

const PERSON: Record<ProfileSection, Ask> = {
  identity: (name) => `Who is ${name}?`,
  timeline: (name) => `What has ${name} done so far?`,
  team: (name) => `Who works with ${name}?`,
  capabilities: (name) => `What is ${name} good at?`,
  works: (name) => `What has ${name} made?`,
  offerings: (name) => `What can I hire ${name} for?`,
  metrics: (name) => `What results has ${name} had?`,
  testimonials: (name) => `What is it like to work with ${name}?`,
  content: (name) => `What has ${name} written or talked about?`,
  media: () => 'Can you show me some of it?',
  social: (name) => `How do I reach ${name}?`,
};

const BUSINESS: Record<ProfileSection, Ask> = {
  identity: (name) => `What is ${name}?`,
  timeline: (name) => `How did ${name} get here?`,
  team: (name) => `Who is behind ${name}?`,
  capabilities: (name) => `What is ${name} good at?`,
  works: (name) => `What has ${name} done, and for whom?`,
  offerings: (name) => `What does ${name} offer, and what does it cost?`,
  metrics: (name) => `What results can ${name} show?`,
  testimonials: (name) => `What do people say about ${name}?`,
  content: () => 'Where can I read or watch more?',
  media: () => 'Can you show me some of it?',
  social: (name) => `How do I reach ${name}?`,
};

const PRODUCT: Record<ProfileSection, Ask> = {
  ...BUSINESS,
  timeline: (name) => `What is new in ${name}?`,
  capabilities: (name) => `What can ${name} do?`,
  works: (name) => `Who uses ${name}, and what for?`,
  offerings: (name) => `What does ${name} cost?`,
  metrics: (name) => `How well does ${name} work?`,
  media: (name) => `What does ${name} look like?`,
  social: () => 'How do I get in touch?',
};

const QUESTIONS: Record<EntityType, Record<ProfileSection, Ask>> = {
  individual: PERSON, company: BUSINESS, organization: BUSINESS, product: PRODUCT,
};

export function questionFor(profile: ProfileDataResponseDto, section: ProfileSection): string {
  const { entityType, name } = profile.identity;
  const called = entityType === 'individual' ? name.trim().split(/\s+/)[0] : name.trim();
  return QUESTIONS[entityType][section](called || 'this');
}

/** The first few sentences, then how many are left. */
function few(lines: string[], shown: number): string {
  const rest = lines.length - shown;
  return lines.slice(0, shown).join(' ') + (rest > 0 ? ` And ${rest} more.` : '');
}

/** The first few names in one sentence: "A, B, C and 5 more." */
function fewNames(names: string[], shown: number): string {
  if (names.length === 0) return '';
  const rest = names.length - shown;
  return sentence(names.slice(0, shown).join(', ') + (rest > 0 ? ` and ${rest} more` : ''));
}

/** One line as a sentence, whatever it ended with. */
const sentence = (text: string): string => (/[.!?…”]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** What the agent has to answer with, in the owner's words. Empty when there is nothing. */
export function knownFor(profile: ProfileDataResponseDto, section: ProfileSection): string {
  switch (section) {
    case 'identity': {
      const { tagline, bio, about } = profile.identity;
      return [tagline, bio?.trim() ? bio : about].filter((text) => text?.trim()).map((text) => sentence(text!)).join(' ');
    }
    case 'timeline':
      return few(profile.timeline.map((entry) =>
        sentence([entry.label, entry.organization, formatMonth(entry.date)].filter(Boolean).join(', '))), 3);
    case 'capabilities':
      return fewNames(profile.capabilities.map((entry) => entry.name), 6);
    case 'works':
      return few(profile.works.map((work) => sentence([work.name, work.tagline || work.description].filter(Boolean).join(': '))), 2);
    case 'offerings':
      return few(profile.offerings.map((entry) => sentence([entry.name, entry.price].filter(Boolean).join(', '))), 3);
    case 'metrics':
      return few(profile.metrics.map((entry) => sentence(`${entry.value} ${entry.label}`)), 3);
    case 'testimonials':
      return few(profile.testimonials.map((entry) => `“${entry.text.trim()}” ${sentence(entry.author)}`), 1);
    case 'team':
      return few(profile.team.map((entry) => sentence(`${entry.name}, ${entry.role}`)), 3);
    case 'content':
      return few(profile.content.map((entry) => sentence(entry.title)), 3);
    case 'media':
      return few(profile.media.filter((entry) => entry.type === 'image').map((entry) => sentence(entry.caption || 'An image with no caption')), 3);
    case 'social': {
      const ways = profile.social.links.map((link) => link.label || platformLabel(link.platform));
      if (profile.social.calendarUrl) ways.unshift('a booking link');
      return fewNames(ways, 5).replace(/^./, (first) => first.toUpperCase());
    }
  }
}
