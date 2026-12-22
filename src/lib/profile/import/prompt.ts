import type { EntityType } from '@typings/profileApi';
import { ContentType, TestimonialRelationship, WorkType } from '@typings/profileApi';
import { entityCopy } from '../entityCopy';
import { IMPORT_LIMITS } from './read';

// ─── The prompt an owner runs in their own codebase ──────────────────────────
// Their assistant reads the project; we never do. What comes back is read by
// `read.ts`, and the two must name the same fields: change them together.

const LOOK_AT: Record<EntityType, string> = {
  individual: 'This person built the project. Describe the project as one of their works, the skills it shows, and its releases. Leave "identity" fields null unless this is their own personal site.',
  product: 'The project is the product. "works" are real use cases or customer stories found in the project, not modules of the code. Leave it empty if there are none.',
  company: 'The project belongs to the company. "works" are products it has shipped or cases it has published.',
  organization: 'The project belongs to the organization. "works" are programs or initiatives it has published.',
};

const list = (values: Record<string, string>) => Object.values(values).join(' | ');

/** Everything the assistant needs, on its own: it is pasted somewhere we cannot see. */
export function buildImportPrompt(entityType: EntityType, name: string): string {
  const { noun, capabilityPlural } = entityCopy(entityType);
  const { tagline, bio, about } = IMPORT_LIMITS;

  return `Read this codebase and write a public profile of ${name || `this ${noun}`} (${entityType === 'individual' ? 'a person' : `${noun === 'organization' ? 'an' : 'a'} ${noun}`}) as JSON. A voice agent will use it to answer visitors out loud, and visitors can read it on a public page.

Read, but do not change or run anything. Start with the README, docs, landing page and marketing copy, pricing or plan config, changelog, git tags and history, package manifests, and the main user-facing screens or API routes.

${LOOK_AT[entityType]}

RULES
1. Only write what the files show. Never guess a number, price, date, customer, quote or link. Unknown is null or an empty list, and that is a good answer. Ignore sample, demo, seed, test and placeholder data, and template READMEs: the people, customers and numbers in them are not real.
2. This becomes public. Leave out secrets, keys, tokens, internal URLs, security details, private customer names, personal contact details, and anything unreleased, behind a flag or marked "coming soon".
3. Describe what it does for people, not how the code is built. Say "Export any report as a PDF", not "PdfService with a queue worker". Name technologies only in "technologies".
4. It is read aloud. Plain sentences, no markdown, no emoji, no marketing superlatives.
5. "metrics" are numbers written in the files as results or facts, copied exactly. Not counts you made yourself, such as lines of code.
6. "testimonials" are word for word, with the person who said it. Never write one.
7. Dates are "YYYY-MM". Use the changelog, git tags or commit dates. Leave the entry out if you cannot date it.
8. "source" is the file each entry came from, so the owner can check it.
9. Pick what matters most. At most 12 capabilities, 6 works, 12 timeline entries, 8 offerings, 8 metrics, 10 content.

Write the result to portvilla.json in the project root, and print the same JSON as your whole answer. It must be one valid JSON object in exactly this shape:

{
  "identity": {
    "tagline": "one line, at most ${tagline} characters",
    "bio": "two or three sentences, at most ${bio} characters",
    "about": "the longer story: what it is, who it is for, how it works, what makes it different, its limits. At most ${about} characters",
    "location": null,
    "foundedOrBorn": "year, or null",
    "industry": null,
    "availability": null
  },
  "capabilities": [ { "name": "short name of one of its ${capabilityPlural}", "description": "one or two sentences", "category": null, "source": "README.md" } ],
  "works": [ { "name": "", "type": "${list(WorkType)}", "date": "YYYY-MM", "tagline": "", "description": "", "highlights": ["a concrete outcome"], "technologies": [""], "url": null, "repoUrl": null, "source": "" } ],
  "timeline": [ { "date": "YYYY-MM", "label": "what happened", "category": "${entityType === 'individual' ? 'career | education | certification | award | milestone | product_launch | other' : 'product_launch | milestone | award | other'}", "description": "", "url": null, "source": "" } ],
  "offerings": [ { "name": "plan or service", "price": "as written, or null", "description": "", "features": [""], "cta": { "label": "", "url": "" }, "source": "" } ],
  "metrics": [ { "value": "40%", "label": "faster page loads", "description": "over what period, compared with what", "source": "" } ],
  "testimonials": [ { "text": "", "author": "", "role": null, "organization": null, "relationship": "${list(TestimonialRelationship)}", "source": "" } ],
  "team": [ { "name": "", "role": "", "bio": null, "source": "" } ],
  "content": [ { "type": "${list(ContentType)}", "title": "", "url": "https://", "description": "", "date": null, "source": "" } ],
  "links": [ { "platform": "website | github | linkedin | x | youtube | other", "url": "https://", "label": null } ],
  "bookingUrl": null
}`;
}
