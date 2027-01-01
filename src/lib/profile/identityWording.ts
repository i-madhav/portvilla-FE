import type { EntityType } from '@typings/profileApi';

// ─── The words around identity fields, for setup and the dashboard alike ─────

export interface IdentityWording {
  name: string;
  nameExample: string;
  taglineExample: string;
  bioExample: string;
  aboutExample: string;
  since: string;
  availabilityExample: string;
}

export const IDENTITY_WORDING: Record<EntityType, IdentityWording> = {
  individual: {
    name: 'Your name',
    nameExample: 'Jane Doe',
    taglineExample: 'Full-stack engineer building developer tools',
    bioExample: 'I design and build systems that…',
    aboutExample: 'Your background, what drives you, what you’re working on…',
    since: 'Born',
    availabilityExample: 'Open to freelance',
  },
  company: {
    name: 'Company name',
    nameExample: 'Acme Corp',
    taglineExample: 'Payments infrastructure for online shops',
    bioExample: 'We help teams…',
    aboutExample: 'How the company started, what it does, where it is heading…',
    since: 'Founded',
    availabilityExample: 'Taking on new clients',
  },
  product: {
    name: 'Product name',
    nameExample: 'Acme Ledger',
    taglineExample: 'Bookkeeping that closes itself',
    bioExample: 'Acme Ledger helps small teams…',
    aboutExample: 'The problem it solves, who uses it, what’s next…',
    since: 'Launched',
    availabilityExample: 'Free trial open',
  },
  organization: {
    name: 'Organization name',
    nameExample: 'Open Data Guild',
    taglineExample: 'A community for people who publish open data',
    bioExample: 'We bring together…',
    aboutExample: 'The mission, how it started, what members do…',
    since: 'Founded',
    availabilityExample: 'Accepting new members',
  },
};

/** Said only once the limit is close enough to matter. */
export function limitNote(value: string, max: number | undefined): string | undefined {
  if (!max || max - value.length > max * 0.15) return undefined;
  const left = max - value.length;
  if (left > 0) return `${left} ${left === 1 ? 'character' : 'characters'} left.`;
  // The field stops taking text here, a paste included, so say so.
  return `${max}-character limit reached; anything longer is cut off.`;
}
