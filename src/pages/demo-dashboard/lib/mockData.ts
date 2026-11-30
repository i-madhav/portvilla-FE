// ─────────────────────────────────────────────────────────────────────────────
// Demo dashboard — the entire data surface of this demo, in one file.
//
// Nothing here talks to the network. The views read through one hook boundary
// (`useMockResource`), which is where a real `@api-hooks` query slots in when
// the Conversations and Access features ship; this module is then deleted.
//
// Values are chosen to exercise the design, not to flatter it: one agent has a
// name long enough to truncate, one has zero sessions, one grounding score is
// null, one deflection delta is negative, and one knowledge source is in a
// failed state.
// ─────────────────────────────────────────────────────────────────────────────

/** Anchor for every relative date below. Fixed so a review session and a
 *  screenshot taken a week later show the same numbers. */
export const DEMO_TODAY = '2026-09-02';

// ─── Agents ──────────────────────────────────────────────────────────────────

export type AgentStatus = 'live' | 'draft' | 'paused';

export interface DemoAgent {
  id: string;
  /** Two-letter glyph for the mark tile. Never a real wordmark. */
  glyph: string;
  name: string;
  summary: string;
  status: AgentStatus;
  capabilities: string[];
  /** Conversations this agent has held, all time. */
  sessions: number;
  /** Mean session length in seconds. `null` until a session has ended. */
  avgDurationSec: number | null;
  /** Share of answers traceable to a saved fact, 0–1. `null` when unmeasured. */
  groundedRate: number | null;
  /** Tokens of profile context the agent is given per turn. */
  contextTokens: number;
  voice: string;
  model: string;
  updatedAt: string;
  /** Warm-up latency to first spoken word, in milliseconds. */
  firstWordMs: number | null;
}

export const demoAgents: DemoAgent[] = [
  {
    id: 'agt_portfolio',
    glyph: 'PF',
    name: 'Portfolio Host',
    summary:
      'Answers visitors on the public profile — walks them through work, timeline and capabilities, and hands off to email when it is out of its depth.',
    status: 'live',
    capabilities: ['Voice', 'Grounded', 'Handoff', 'Multilingual'],
    sessions: 412,
    avgDurationSec: 214,
    groundedRate: 0.94,
    contextTokens: 32000,
    voice: 'Aria — warm, measured',
    model: 'claude-sonnet-5',
    updatedAt: '2026-08-31',
    firstWordMs: 640,
  },
  {
    id: 'agt_recruiter',
    glyph: 'RS',
    name: 'Recruiter Screen — technical depth, compensation and availability triage',
    summary:
      'A stricter persona for inbound recruiters. Refuses to speculate on compensation, confirms availability windows, and logs every question it could not answer.',
    status: 'live',
    capabilities: ['Voice', 'Grounded', 'Strict scope'],
    sessions: 88,
    avgDurationSec: 143,
    groundedRate: 0.97,
    contextTokens: 16000,
    voice: 'Rune — even, unhurried',
    model: 'claude-haiku-4-5',
    updatedAt: '2026-08-27',
    firstWordMs: 380,
  },
  {
    id: 'agt_studio',
    glyph: 'SN',
    name: 'Studio Notes',
    summary:
      'Reads back process notes for in-progress work. Still a draft — it has no published voice yet, so no visitor has reached it.',
    status: 'draft',
    capabilities: ['Text only', 'Ungrounded'],
    sessions: 0,
    avgDurationSec: null,
    groundedRate: null,
    contextTokens: 8000,
    voice: 'Not assigned',
    model: 'claude-haiku-4-5',
    updatedAt: '2026-08-12',
    firstWordMs: null,
  },
];

// ─── Conversations ───────────────────────────────────────────────────────────

export type ConversationOutcome = 'answered' | 'handed-off' | 'abandoned';
export type VisitorKind = 'guest' | 'signed-in';

export interface DemoConversation {
  id: string;
  agentId: string;
  /** Display name of the visitor, or the city we inferred for a guest. */
  visitor: string;
  kind: VisitorKind;
  /** ISO timestamp the session started. */
  startedAt: string;
  /** `null` while a session is still running. */
  durationSec: number | null;
  turns: number;
  outcome: ConversationOutcome;
  /** The question that opened the session, verbatim. */
  opener: string;
  /** Facts the agent cited. Empty when it answered from persona alone. */
  citedSources: string[];
  /** What the agent could not answer, if anything. */
  gap: string | null;
}

export const demoConversations: DemoConversation[] = [
  {
    id: 'cnv_9482',
    agentId: 'agt_portfolio',
    visitor: 'Marta Oyelaran',
    kind: 'signed-in',
    startedAt: '2026-09-02T09:12:00Z',
    durationSec: null,
    turns: 6,
    outcome: 'answered',
    opener: 'Can you walk me through the Halden rebrand end to end?',
    citedSources: ['Works — Halden rebrand', 'Timeline — 2025'],
    gap: null,
  },
  {
    id: 'cnv_9481',
    agentId: 'agt_recruiter',
    visitor: 'Guest · Lisbon',
    kind: 'guest',
    startedAt: '2026-09-02T08:41:00Z',
    durationSec: 168,
    turns: 9,
    outcome: 'handed-off',
    opener: 'What would it take to bring you in as a fractional design lead for two quarters?',
    citedSources: ['Identity — Availability'],
    gap: 'Day rate for fractional engagements',
  },
  {
    id: 'cnv_9479',
    agentId: 'agt_portfolio',
    visitor: 'Ines Kowalczyk',
    kind: 'signed-in',
    startedAt: '2026-09-01T17:03:00Z',
    durationSec: 402,
    turns: 22,
    outcome: 'answered',
    opener: 'Which of these projects did you take from research through to shipped?',
    citedSources: ['Works — Halden rebrand', 'Works — Ferrous CMS', 'Capabilities'],
    gap: null,
  },
  {
    id: 'cnv_9478',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Toronto',
    kind: 'guest',
    startedAt: '2026-09-01T14:22:00Z',
    durationSec: 46,
    turns: 2,
    outcome: 'abandoned',
    opener: 'hello?',
    citedSources: [],
    gap: null,
  },
  {
    id: 'cnv_9476',
    agentId: 'agt_recruiter',
    visitor: 'Devon Aluko',
    kind: 'signed-in',
    startedAt: '2026-08-31T11:48:00Z',
    durationSec: 231,
    turns: 14,
    outcome: 'answered',
    opener: 'Are you open to relocating, and what is your notice period?',
    citedSources: ['Identity — Availability', 'Identity — Location'],
    gap: null,
  },
  {
    id: 'cnv_9474',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Berlin',
    kind: 'guest',
    startedAt: '2026-08-31T09:15:00Z',
    durationSec: 187,
    turns: 11,
    outcome: 'answered',
    opener: 'How do you usually run a discovery phase with a team that has no researcher?',
    citedSources: ['Capabilities — Research ops'],
    gap: null,
  },
  {
    id: 'cnv_9471',
    agentId: 'agt_portfolio',
    visitor: 'Soren Vestergaard',
    kind: 'signed-in',
    startedAt: '2026-08-30T16:30:00Z',
    durationSec: 298,
    turns: 17,
    outcome: 'answered',
    opener: 'What was the measurable outcome of the Ferrous CMS migration?',
    citedSources: ['Works — Ferrous CMS', 'Proof — Metrics'],
    gap: null,
  },
  {
    id: 'cnv_9470',
    agentId: 'agt_recruiter',
    visitor: 'Guest · Singapore',
    kind: 'guest',
    startedAt: '2026-08-30T02:11:00Z',
    durationSec: 92,
    turns: 5,
    outcome: 'handed-off',
    opener: 'Do you have experience with regulated fintech products?',
    citedSources: [],
    gap: 'Regulated fintech experience',
  },
  {
    id: 'cnv_9468',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Mexico City',
    kind: 'guest',
    startedAt: '2026-08-29T19:44:00Z',
    durationSec: 156,
    turns: 8,
    outcome: 'answered',
    opener: '¿Trabajas con equipos en Latinoamérica?',
    citedSources: ['Identity — Languages'],
    gap: null,
  },
  {
    id: 'cnv_9466',
    agentId: 'agt_portfolio',
    visitor: 'Amara Nwosu',
    kind: 'signed-in',
    startedAt: '2026-08-29T13:05:00Z',
    durationSec: 511,
    turns: 28,
    outcome: 'answered',
    opener: 'Tell me about the hardest tradeoff you made on the Halden work.',
    citedSources: ['Works — Halden rebrand', 'Timeline — 2025', 'Capabilities'],
    gap: null,
  },
  {
    id: 'cnv_9463',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Dublin',
    kind: 'guest',
    startedAt: '2026-08-28T15:20:00Z',
    durationSec: 133,
    turns: 7,
    outcome: 'answered',
    opener: 'Who did you work with on the design system?',
    citedSources: ['Timeline — 2024'],
    gap: null,
  },
  {
    id: 'cnv_9461',
    agentId: 'agt_recruiter',
    visitor: 'Guest · New York',
    kind: 'guest',
    startedAt: '2026-08-28T10:02:00Z',
    durationSec: 74,
    turns: 4,
    outcome: 'abandoned',
    opener: 'salary?',
    citedSources: [],
    gap: 'Compensation expectations',
  },
  {
    id: 'cnv_9458',
    agentId: 'agt_portfolio',
    visitor: 'Tomas Brandt',
    kind: 'signed-in',
    startedAt: '2026-08-27T18:37:00Z',
    durationSec: 264,
    turns: 15,
    outcome: 'answered',
    opener: 'What is your take on design systems for teams under ten people?',
    citedSources: ['Capabilities — Systems'],
    gap: null,
  },
  {
    id: 'cnv_9456',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Nairobi',
    kind: 'guest',
    startedAt: '2026-08-27T08:19:00Z',
    durationSec: 205,
    turns: 12,
    outcome: 'answered',
    opener: 'Can I see the research artefacts behind the Halden case study?',
    citedSources: ['Works — Halden rebrand'],
    gap: null,
  },
  {
    id: 'cnv_9453',
    agentId: 'agt_recruiter',
    visitor: 'Priya Ramanathan',
    kind: 'signed-in',
    startedAt: '2026-08-26T14:55:00Z',
    durationSec: 189,
    turns: 10,
    outcome: 'answered',
    opener: 'Which parts of the stack do you actually write yourself?',
    citedSources: ['Capabilities', 'Works — Ferrous CMS'],
    gap: null,
  },
  {
    id: 'cnv_9451',
    agentId: 'agt_portfolio',
    visitor: 'Guest · São Paulo',
    kind: 'guest',
    startedAt: '2026-08-26T11:30:00Z',
    durationSec: 118,
    turns: 6,
    outcome: 'answered',
    opener: 'Are you available for a short advisory engagement?',
    citedSources: ['Identity — Availability'],
    gap: null,
  },
  {
    id: 'cnv_9448',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Manchester',
    kind: 'guest',
    startedAt: '2026-08-25T16:12:00Z',
    durationSec: 241,
    turns: 13,
    outcome: 'answered',
    opener: 'How do you handle a stakeholder who keeps reopening settled decisions?',
    citedSources: ['Capabilities — Facilitation'],
    gap: null,
  },
  {
    id: 'cnv_9446',
    agentId: 'agt_portfolio',
    visitor: 'Nils Haugen',
    kind: 'signed-in',
    startedAt: '2026-08-25T09:41:00Z',
    durationSec: 327,
    turns: 19,
    outcome: 'answered',
    opener: 'Walk me through the Ferrous CMS architecture decisions.',
    citedSources: ['Works — Ferrous CMS', 'Capabilities'],
    gap: null,
  },
  {
    id: 'cnv_9443',
    agentId: 'agt_recruiter',
    visitor: 'Guest · Amsterdam',
    kind: 'guest',
    startedAt: '2026-08-24T13:08:00Z',
    durationSec: 97,
    turns: 5,
    outcome: 'handed-off',
    opener: 'Would you consider a full-time role at a Series B company?',
    citedSources: ['Identity — Availability'],
    gap: 'Full-time appetite',
  },
  {
    id: 'cnv_9441',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Seoul',
    kind: 'guest',
    startedAt: '2026-08-24T04:26:00Z',
    durationSec: 162,
    turns: 9,
    outcome: 'answered',
    opener: 'What tools do you use for prototyping motion?',
    citedSources: ['Capabilities — Motion'],
    gap: null,
  },
  {
    id: 'cnv_9438',
    agentId: 'agt_portfolio',
    visitor: 'Elif Demirtas',
    kind: 'signed-in',
    startedAt: '2026-08-23T17:50:00Z',
    durationSec: 288,
    turns: 16,
    outcome: 'answered',
    opener: 'Which project are you proudest of and why?',
    citedSources: ['Works — Halden rebrand', 'Timeline — 2025'],
    gap: null,
  },
  {
    id: 'cnv_9436',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Melbourne',
    kind: 'guest',
    startedAt: '2026-08-23T06:33:00Z',
    durationSec: 51,
    turns: 3,
    outcome: 'abandoned',
    opener: 'is this a real person',
    citedSources: [],
    gap: null,
  },
  {
    id: 'cnv_9433',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Warsaw',
    kind: 'guest',
    startedAt: '2026-08-22T15:14:00Z',
    durationSec: 176,
    turns: 10,
    outcome: 'answered',
    opener: 'Do you have any published writing on interface density?',
    citedSources: ['Content — Writing'],
    gap: null,
  },
  {
    id: 'cnv_9431',
    agentId: 'agt_recruiter',
    visitor: 'Guest · Austin',
    kind: 'guest',
    startedAt: '2026-08-22T09:07:00Z',
    durationSec: 122,
    turns: 7,
    outcome: 'answered',
    opener: 'What timezone do you work in and how much overlap can you offer?',
    citedSources: ['Identity — Location'],
    gap: null,
  },
  {
    id: 'cnv_9428',
    agentId: 'agt_portfolio',
    visitor: 'Guest · Copenhagen',
    kind: 'guest',
    startedAt: '2026-08-21T12:45:00Z',
    durationSec: 213,
    turns: 12,
    outcome: 'answered',
    opener: 'How do you decide when a design system is worth building?',
    citedSources: ['Capabilities — Systems'],
    gap: null,
  },
  {
    id: 'cnv_9425',
    agentId: 'agt_portfolio',
    visitor: 'Yusuf Karim',
    kind: 'signed-in',
    startedAt: '2026-08-20T10:29:00Z',
    durationSec: 349,
    turns: 20,
    outcome: 'answered',
    opener: 'Can you summarise your last three roles in order?',
    citedSources: ['Timeline — 2023', 'Timeline — 2024', 'Timeline — 2025'],
    gap: null,
  },
];

// ─── Knowledge sources ───────────────────────────────────────────────────────

export type SourceKind = 'document' | 'link' | 'transcript';
export type SourceState = 'indexed' | 'indexing' | 'failed';

export interface DemoSource {
  id: string;
  kind: SourceKind;
  title: string;
  /** Where it came from, shown under the title. */
  origin: string;
  state: SourceState;
  /** Facts extracted and available to the agent. */
  facts: number;
  /** Share of this source the agent has actually cited, 0–1. */
  coverage: number;
  updatedAt: string;
}

export const demoSources: DemoSource[] = [
  {
    id: 'src_identity',
    kind: 'document',
    title: 'Identity & availability',
    origin: 'Profile — written directly',
    state: 'indexed',
    facts: 24,
    coverage: 0.88,
    updatedAt: '2026-08-31',
  },
  {
    id: 'src_halden',
    kind: 'document',
    title: 'Halden rebrand — full case study with research appendix and stakeholder notes',
    origin: 'Uploaded · halden-case-study.pdf',
    state: 'indexed',
    facts: 61,
    coverage: 0.72,
    updatedAt: '2026-08-29',
  },
  {
    id: 'src_ferrous',
    kind: 'document',
    title: 'Ferrous CMS migration write-up',
    origin: 'Uploaded · ferrous-migration.md',
    state: 'indexed',
    facts: 38,
    coverage: 0.64,
    updatedAt: '2026-08-27',
  },
  {
    id: 'src_writing',
    kind: 'link',
    title: 'Interface density, revisited',
    origin: 'Synced · personal writing feed',
    state: 'indexed',
    facts: 12,
    coverage: 0.41,
    updatedAt: '2026-08-24',
  },
  {
    id: 'src_talks',
    kind: 'link',
    title: 'Conference talks index',
    origin: 'Synced · speaking page',
    state: 'indexing',
    facts: 0,
    coverage: 0,
    updatedAt: '2026-09-02',
  },
  {
    id: 'src_transcripts',
    kind: 'transcript',
    title: 'Answered-question log — August',
    origin: 'Generated · from 26 conversations',
    state: 'indexed',
    facts: 47,
    coverage: 0.95,
    updatedAt: '2026-09-01',
  },
  {
    id: 'src_gaps',
    kind: 'transcript',
    title: 'Unanswered-question log',
    origin: 'Generated · from handoffs',
    state: 'failed',
    facts: 0,
    coverage: 0,
    updatedAt: '2026-09-02',
  },
];

// ─── Access keys ─────────────────────────────────────────────────────────────

export interface DemoKey {
  id: string;
  label: string;
  /** Full value. The UI masks it until the holder reveals it. */
  secret: string;
  scope: 'read' | 'write' | 'admin';
  createdAt: string;
  /** `null` when the key has never been used. */
  lastUsedAt: string | null;
  requests30d: number;
}

export const demoKeys: DemoKey[] = [
  {
    id: 'key_site',
    label: 'Public profile embed',
    secret: 'pv_live_7f3ab19c4e2d5081',
    scope: 'read',
    createdAt: '2026-05-14',
    lastUsedAt: '2026-09-02',
    requests30d: 4128,
  },
  {
    id: 'key_studio',
    label: 'Studio automation',
    secret: 'pv_live_2c8d40b7fa961e35',
    scope: 'write',
    createdAt: '2026-07-02',
    lastUsedAt: '2026-08-30',
    requests30d: 216,
  },
  {
    id: 'key_backup',
    label: 'Nightly knowledge export',
    secret: 'pv_live_a51e6d0392c7b4f8',
    scope: 'read',
    createdAt: '2026-08-19',
    lastUsedAt: null,
    requests30d: 0,
  },
];

// ─── Setup checklist ─────────────────────────────────────────────────────────

export interface DemoSetupStep {
  id: string;
  label: string;
  done: boolean;
  /** Where the row sends you when it is not yet done. */
  target: 'knowledge' | 'access';
}

export const demoSetupSteps: DemoSetupStep[] = [
  { id: 'step_knowledge', label: 'Ground your agent in at least three saved sources', done: true, target: 'knowledge' },
  { id: 'step_voice', label: 'Assign a voice and publish the profile', done: true, target: 'access' },
  { id: 'step_gaps', label: 'Answer the three questions your agent could not', done: false, target: 'knowledge' },
];

// ─── Derived aggregates ──────────────────────────────────────────────────────
// Computed, never hand-typed, so every headline number on screen is the sum of
// the rows underneath it. A reviewer can check the arithmetic by counting.

export interface ConversationTotals {
  conversations: number;
  answered: number;
  handedOff: number;
  abandoned: number;
  /** Seconds. Live sessions contribute nothing until they end. */
  totalDurationSec: number;
  /** `null` when nothing has completed yet. */
  avgDurationSec: number | null;
  /** Share of sessions that ended answered, 0–1. */
  resolutionRate: number;
  live: number;
}

export function totalsFor(rows: DemoConversation[]): ConversationTotals {
  const completed = rows.filter((row) => row.durationSec !== null);
  const totalDurationSec = completed.reduce((sum, row) => sum + (row.durationSec ?? 0), 0);
  const answered = rows.filter((row) => row.outcome === 'answered').length;
  return {
    conversations: rows.length,
    answered,
    handedOff: rows.filter((row) => row.outcome === 'handed-off').length,
    abandoned: rows.filter((row) => row.outcome === 'abandoned').length,
    totalDurationSec,
    avgDurationSec: completed.length ? Math.round(totalDurationSec / completed.length) : null,
    resolutionRate: rows.length ? answered / rows.length : 0,
    live: rows.filter((row) => row.durationSec === null).length,
  };
}

/** Questions the agents could not answer, most recent first. */
export function openGaps(rows: DemoConversation[]): { id: string; gap: string; startedAt: string }[] {
  return rows
    .filter((row): row is DemoConversation & { gap: string } => row.gap !== null)
    .map((row) => ({ id: row.id, gap: row.gap, startedAt: row.startedAt }));
}
