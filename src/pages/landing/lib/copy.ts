/*
 * Every word on the landing page, in one place. Q3 (who the page speaks to
 * first) is still open in the launch plan; its answer edits this file only.
 * Every factual claim here must be true of what has shipped.
 */

export const HEADLINE = ['Your portfolio, answering', 'questions out loud.'] as const;

export const NAV = {
  signIn: 'Sign in',
  create: 'Create your agent',
  skip: 'Skip intro',
  hint: 'Scroll to enter',
} as const;

/* The voice lines are the agreed wording from decision 0009 (agent repo): say what
   the voice is and what happens to the visitor's before the microphone is on. */
export const VOICE = {
  talk: 'Talk to Portvilla',
  consent:
    'You’re talking to an AI assistant. Your mic turns on only when you tap. What you say is turned into text by our speech providers so it can answer; we don’t keep a recording or a transcript.',
  listening: 'Listening. Go ahead and ask.',
  notReady: 'Portvilla’s voice is still connecting. Try again in a moment.',
  connecting: 'Connecting to Portvilla…',
  micBlocked: 'Your browser blocked the microphone. Allow it for this site, then tap again.',
} as const;

/*
 * The sections. Claims about what is not built yet carry BETA (owner, L3,
 * 2026-12-08): conversations, the gap list and LinkedIn import arrive in Phase 2
 * of the launch plan (2.1, 2.2, 2.4, 2.6); take the tag off as each ships.
 * Sign-up starts from a description or a CV, not a link (owner, L4).
 */
export const BETA = 'Coming in the beta';

/* In-page anchors: the header's links and the footer's. */
export const SECTIONS = [
  { id: 'features', label: 'What it does' },
  { id: 'dashboard', label: 'Your dashboard' },
  { id: 'how', label: 'How it works' },
  { id: 'privacy', label: 'Privacy' },
] as const;

export const SOURCES = {
  title: 'Starts from what you already have',
  items: [
    { icon: 'edit', label: 'A few lines about what you do', beta: false },
    { icon: 'file', label: 'Your CV or résumé (PDF)', beta: false },
    { icon: 'user', label: 'Your LinkedIn export', beta: true },
  ],
} as const;

export type FeatureCard = 'conversation' | 'project' | 'draft' | 'gaps';

export const FEATURES = [
  {
    key: 'ask',
    label: 'Visitors ask',
    title: 'Questions, answered out loud',
    desc: 'Anyone who opens your page can ask what they would ask you. It answers in your words, from what you saved.',
    points: [
      { t: 'In your words', d: 'Answers come from your page' },
      { t: 'Any time zone', d: 'It picks up when you can’t' },
      { t: 'Your language', d: 'It speaks the one you pick' },
      { t: 'Honest gaps', d: 'It says when it doesn’t know' },
    ],
    card: 'conversation',
    orb: 'speaking',
    beta: false,
  },
  {
    key: 'show',
    label: 'It shows the work',
    title: 'The right project, on screen',
    desc: 'While it talks, it puts the matching project in front of them: the case study, the numbers, the link.',
    points: [
      { t: 'Projects as slides', d: 'Drafted from your description' },
      { t: 'Follows the talk', d: 'Changes with each answer' },
      { t: 'Numbers that show', d: 'Results drawn on the slide' },
      { t: 'Reads without sound', d: 'Everything is on the page too' },
    ],
    card: 'project',
    orb: 'idle',
    beta: false,
  },
  {
    key: 'check',
    label: 'You check it',
    title: 'You read it before anyone else does',
    desc: 'It drafts your sections from your description. You read each one, fix what is off, and save.',
    points: [
      { t: 'About', d: 'Who you are, in two lines' },
      { t: 'Projects', d: 'The work worth showing' },
      { t: 'Experience', d: 'Roles and dates' },
      { t: 'Voice', d: 'How it sounds' },
    ],
    card: 'draft',
    orb: 'idle',
    beta: false,
  },
  {
    key: 'gaps',
    label: 'You see the gaps',
    title: 'Every question comes back to you',
    desc: 'Conversations land in your dashboard. Questions it could not answer wait in a list; add the answer once.',
    points: [
      { t: 'Every conversation', d: 'Read them back any time' },
      { t: 'Unanswered list', d: 'Gaps, counted' },
      { t: 'Answer once', d: 'It knows from then on' },
      { t: 'Your call', d: 'Take the page down any time' },
    ],
    card: 'gaps',
    orb: 'listening',
    beta: true,
  },
] as const satisfies readonly {
  key: string;
  label: string;
  title: string;
  desc: string;
  points: readonly { t: string; d: string }[];
  card: FeatureCard;
  orb: 'idle' | 'listening' | 'speaking';
  beta: boolean;
}[];

/* The sample cards beside the tabs: illustrations, labelled as samples. */
export const CARDS = {
  sample: 'Sample',
  conversation: {
    live: 'Live',
    url: 'portvilla.in/priya-nair',
    question: 'Is she open to senior roles?',
    answer: 'Yes, senior product design roles in Berlin or remote. Her checkout work at Ledgerly is the best place to start.',
  },
  project: {
    tag: 'Project',
    count: '2 / 4',
    note: 'On screen while it talks',
    title: 'Ledgerly checkout',
    desc: 'One design system for checkout across web and app.',
  },
  draft: {
    title: 'Your draft',
    action: 'Save',
    rows: [
      { label: 'About', status: 'Ready' },
      { label: 'Projects · 4', status: 'Ready' },
      { label: 'Experience', status: 'Needs a look' },
      { label: 'Voice', status: 'Calm · English' },
    ],
  },
  gaps: {
    title: 'Couldn’t answer',
    action: 'Add answer',
    rows: [
      { q: 'What’s your notice period?', n: 4 },
      { q: 'Do you work with agencies?', n: 2 },
      { q: 'Can I see the Ledgerly case study?', n: 1 },
    ],
  },
} as const;

export const DAWN = {
  title: 'See what people wanted to know.',
  body: 'Every conversation lands in your dashboard. Questions your agent couldn’t answer wait in a list; add the answer once and it knows it from then on.',
  cta: 'Open your dashboard',
  week: { label: 'New conversations', value: '+23 this week' },
  overview: {
    title: 'Overview',
    note: 'Sample data · last 30 days',
    metrics: [
      { label: 'Conversations', value: '128' },
      { label: 'Average length', value: '3:12' },
      { label: 'Unanswered', value: '6' },
    ],
  },
  gap: { q: 'What’s your notice period?', action: 'Add answer' },
  steps: ['Someone asks', 'It answers from your page', 'Gaps land in your list', 'You add the answer once'],
} as const;

export const HOW = {
  eyebrow: 'How it works',
  title: ['Live in one sitting,', 'from one description.'],
  lede: 'Describe what you do, or upload your CV. Portvilla drafts the page and the agent; you check it and share one link.',
  steps: [
    { icon: 'edit', title: 'Describe what you do', body: 'A few lines about your work, or your CV as a PDF.' },
    { icon: 'check', title: 'Check the draft', body: 'It writes your sections and slides. Fix anything before it goes public.' },
    { icon: 'share', title: 'Share your page', body: 'Anyone with the link can talk to your agent, or read the page if they’d rather not.' },
  ],
} as const;

/* Two tones: the second clause is the quieter one. */
export const STATEMENT = [
  'Portvilla gives your work a voice. It answers what people would ask you and puts the project that proves it on screen,',
  'whether you’re asleep, busy or in another time zone.',
] as const;

/* "0 recordings kept" holds until launch item 2.1 adds owner-enabled transcripts: revisit it there. */
export const FACTS = {
  numbers: [
    { value: '1', label: 'Description to get started' },
    { value: '24', label: 'Hours a day it can answer for you' },
  ],
  quote: 'The mic waits for a tap. Speech becomes text so the agent can answer; the audio isn’t stored. If the answer isn’t on your page, it says so.',
  source: 'How Portvilla handles a conversation',
  zero: { value: '0', label: 'recordings kept' },
} as const;

export const FOOTER = {
  title: ['Let your page do', 'the talking.'],
  note: 'Free during the alpha. You can take your page down any time.',
  speaking: 'Speaking for Priya',
  line: 'Priya’s offline right now, but I can walk you through her checkout work.',
  onPage: 'On this page',
  copyright: '© 2026 Portvilla',
} as const;
