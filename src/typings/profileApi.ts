// ─── Profile API — request / response types ─────────────────────────────────
// This is the single source of truth for every DTO, enum, and response shape
// consumed by the frontend. Matches the BE Swagger spec exactly.

// ─── Enums ────────────────────────────────────────────────────────────────────

export const EntityType = {
  Individual: 'individual',
  Company: 'company',
  Product: 'product',
  Organization: 'organization',
} as const;

export type EntityType = (typeof EntityType)[keyof typeof EntityType];

export const ProfileVisibility = {
  Public: 'public',
  Private: 'private',
  Protected: 'protected',
} as const;

export type ProfileVisibility = (typeof ProfileVisibility)[keyof typeof ProfileVisibility];

export const WorkType = {
  Project: 'project',
  Product: 'product',
  CaseStudy: 'case_study',
  Artwork: 'artwork',
  Research: 'research',
  Other: 'other',
} as const;

export type WorkType = (typeof WorkType)[keyof typeof WorkType];

export const TimelineCategory = {
  Career: 'career',
  Education: 'education',
  Certification: 'certification',
  Award: 'award',
  Milestone: 'milestone',
  ProductLaunch: 'product_launch',
  Other: 'other',
} as const;

export type TimelineCategory = (typeof TimelineCategory)[keyof typeof TimelineCategory];

export const CapabilityProficiency = {
  Familiar: 'familiar',
  Proficient: 'proficient',
  Expert: 'expert',
} as const;

export type CapabilityProficiency = (typeof CapabilityProficiency)[keyof typeof CapabilityProficiency];

export const TestimonialRelationship = {
  Colleague: 'colleague',
  Manager: 'manager',
  Client: 'client',
  User: 'user',
  Investor: 'investor',
  Other: 'other',
} as const;

export type TestimonialRelationship = (typeof TestimonialRelationship)[keyof typeof TestimonialRelationship];

export const ContentType = {
  Blog: 'blog',
  Talk: 'talk',
  Paper: 'paper',
  Video: 'video',
  Podcast: 'podcast',
  Course: 'course',
  Other: 'other',
} as const;

export type ContentType = (typeof ContentType)[keyof typeof ContentType];

export const LlmProvider = {
  OpenAi: 'openai',
  Anthropic: 'anthropic',
  Groq: 'groq',
  DeepSeek: 'deepseek',
  Ollama: 'ollama',
  Custom: 'custom',
} as const;

export type LlmProvider = (typeof LlmProvider)[keyof typeof LlmProvider];

export const AgentTone = {
  Formal: 'formal',
  Balanced: 'balanced',
  Casual: 'casual',
} as const;

export type AgentTone = (typeof AgentTone)[keyof typeof AgentTone];

export const AgentVerbosity = {
  Concise: 'concise',
  Detailed: 'detailed',
} as const;

export type AgentVerbosity = (typeof AgentVerbosity)[keyof typeof AgentVerbosity];

export const AgentTechnicalDepth = {
  High: 'high',
  Medium: 'medium',
  Low: 'low',
} as const;

export type AgentTechnicalDepth = (typeof AgentTechnicalDepth)[keyof typeof AgentTechnicalDepth];

export const AgentSpeakingSpeed = {
  Slow: 'slow',
  Normal: 'normal',
  Fast: 'fast',
} as const;

export type AgentSpeakingSpeed = (typeof AgentSpeakingSpeed)[keyof typeof AgentSpeakingSpeed];

// ─── Agent stack enums ───────────────────────────────────────────────────────

export const PipelineKind = {
  SttLlmTts: 'stt_llm_tts',
  Realtime: 'realtime',
  HalfCascade: 'half_cascade',
} as const;

export type PipelineKind = (typeof PipelineKind)[keyof typeof PipelineKind];

export const ListenMode = { Primary: 'primary', Multilingual: 'multilingual' } as const;
export type ListenMode = (typeof ListenMode)[keyof typeof ListenMode];

export const ReplyLanguage = { Primary: 'primary', MatchVisitor: 'match_visitor' } as const;
export type ReplyLanguage = (typeof ReplyLanguage)[keyof typeof ReplyLanguage];

export const TurnPatience = { Quick: 'quick', Balanced: 'balanced', Patient: 'patient' } as const;
export type TurnPatience = (typeof TurnPatience)[keyof typeof TurnPatience];

// ─── Nested DTOs ──────────────────────────────────────────────────────────────

export interface IdentityDto {
  entityType: EntityType;
  name: string;

  tagline?: string | null;
  bio?: string | null;
  about?: string | null;
  primaryImage?: string | null;
  coverImage?: string | null;
  location?: string | null;
  foundedOrBorn?: string | null;
  industry?: string | null;
  availability?: string | null;
}

export interface UpdateIdentityDto {
  entityType?: EntityType;
  name?: string;
  tagline?: string | null;
  bio?: string | null;
  about?: string | null;
  primaryImage?: string | null;
  coverImage?: string | null;
  location?: string | null;
  foundedOrBorn?: string | null;
  industry?: string | null;
  availability?: string | null;
}

/**
 * Stable identifier the backend mints for every array entry, 8 chars of
 * `[a-z0-9]`, unique within its own section.
 *
 * **Round-trip it on PATCH.** An entry that arrives without a key is treated as
 * new and is re-keyed, which silently changes the slide ids the voice agent
 * addresses content by. Editors must carry `key` through untouched — never
 * rebuild an entry object field by field.
 */
export type EntryKey = string;

/**
 * One stage of a work's arc: discovery → beta → GA → scale.
 *
 * `summary` is what the agent says aloud when the stage appears — one breath,
 * capped at {@link STAGE_SUMMARY_MAX_LENGTH} by the API. `detail` is held back
 * until a visitor asks to go deeper.
 */
export interface StageEntryDto {
  key?: EntryKey;
  label: string;
  status: 'active' | 'completed' | 'in-progress' | 'archived';
  summary: string;
  detail: string | null;
  date: string | null;
  endDate: string | null;
  highlights: string[];
}

/** Mirrors the API's `@MaxLength(200)` on a stage summary. */
export const STAGE_SUMMARY_MAX_LENGTH = 200;

/** Mirrors the API's `MAX_STAGES_PER_WORK`. */
export const MAX_STAGES_PER_WORK = 20;

/**
 * An owner-drawn region on a screenshot: what the agent may point at, and the
 * one line it may say about it. Geometry is a percentage of the image's own
 * box, so the region holds at any displayed size. Plan §15.
 */
export interface HotspotDto {
  key?: EntryKey;
  /** ≤ {@link HOTSPOT_LABEL_MAX_LENGTH} — "Export button". */
  label: string;
  /** ≤ {@link HOTSPOT_NOTE_MAX_LENGTH}. Agent-side only; never on a visitor's screen. */
  note: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Mirrors the API's `HotspotDto` bounds. */
export const HOTSPOT_LABEL_MAX_LENGTH = 40;
export const HOTSPOT_NOTE_MAX_LENGTH = 280;
export const MAX_HOTSPOTS_PER_SCREENSHOT = 8;

/**
 * A work's screenshot. The API mints `key` on write, so a screenshot saved
 * before keys existed arrives without one and gets it on the next save.
 */
export interface ScreenshotDto {
  key?: EntryKey;
  url: string;
  caption: string | null;
  hotspots?: HotspotDto[];
}

export interface WorkEntryDto {
  key?: EntryKey;
  type: WorkType;
  name: string;
  tagline: string | null;
  description: string;
  url: string | null;
  repoUrl: string | null;
  coverImage: string | null;
  screenshots: ScreenshotDto[];
  technologies: string[];
  tags: string[];
  status: 'active' | 'completed' | 'in-progress' | 'archived';
  highlights: string[];
  featured: boolean;
  codeSnippets: { language: string; code: string; description: string | null }[];
  /** When this work happened. Required — narration needs a time anchor. */
  date: string;
  /** The work's arc, in order. Array order *is* the order — there is no rank field. */
  stages: StageEntryDto[];
}

export interface TimelineEntryDto {
  key?: EntryKey;
  category: TimelineCategory;
  date: string; // "YYYY-MM"
  endDate: string | null;
  label: string;
  organization: string | null;
  organizationLogoUrl: string | null;
  description: string | null;
  highlight: boolean;
  url: string | null;
}

export interface CapabilityEntryDto {
  key?: EntryKey;
  name: string;
  description: string | null;
  icon: string | null; // Lucide icon name
  category: string | null;
  proficiency: CapabilityProficiency | null;
  yearsOfExperience: number | null;
}

export interface OfferingEntryDto {
  key?: EntryKey;
  name: string;
  description: string;
  icon: string | null;
  price: string | null;
  features: string[];
  highlighted: boolean;
  tags: string[];
  cta: { label: string; url: string } | null;
}

export interface MetricEntryDto {
  key?: EntryKey;
  value: string; // e.g. "5k+"
  label: string; // e.g. "GitHub Stars"
  description: string | null;
  icon: string | null;
  category: string | null;
}

export interface TestimonialEntryDto {
  key?: EntryKey;
  text: string;
  author: string;
  role: string | null;
  organization: string | null;
  avatarUrl: string | null;
  relationship: TestimonialRelationship;
  featured: boolean;
}

export interface TeamMemberEntryDto {
  key?: EntryKey;
  name: string;
  role: string;
  bio: string | null;
  avatarUrl: string | null;
  links: { platform: string; url: string }[];
}

export interface MediaEntryDto {
  key?: EntryKey;
  url: string;
  caption: string | null;
  type: 'image' | 'video';
  category: string | null;
}

export interface ContentEntryDto {
  key?: EntryKey;
  type: ContentType;
  title: string;
  url: string;
  description: string | null;
  thumbnailUrl: string | null;
  date: string | null;
  tags: string[];
  featured: boolean;
}

export interface SocialDto {
  links: { platform: string; url: string; label: string | null }[];
  email: string | null;
  phone: string | null;
  calendarUrl: string | null;
}

export interface AiSettingsDto {
  provider: LlmProvider;
  apiKey?: string | null;
  model?: string | null;
  baseUrl?: string | null;
}

export interface UpdateAgentPersonaDto {
  agentName?: string; // max 32 chars
  tone?: AgentTone;
  verbosity?: AgentVerbosity;
  technicalDepth?: AgentTechnicalDepth;
  keepConversations?: boolean;
}

// ─── Agent stack ─────────────────────────────────────────────────────────────
// What the agent runs on. Model ids are LiveKit Inference descriptors validated
// by the BE against its catalog; the FE renders options from
// `GET /profiles/agent-stack/catalog` and never hardcodes one.

export interface AgentStackDto {
  /** Ready-made preset in use, or `null` once any engine field is customised. */
  preset: string | null;
  pipeline: PipelineKind;
  language: { primary: string; listen: ListenMode; reply: ReplyLanguage };
  stt: { model: string; keyterms: string[] };
  llm: { model: string };
  /** `voice` is `"<model>:<voiceId>"`. */
  tts: { voice: string; speed: AgentSpeakingSpeed };
  turnTaking: { allowInterruptions: boolean; patience: TurnPatience };
}

/** A PATCH: every group optional, every field inside it optional. */
export type UpdateAgentStackDto = {
  [G in keyof AgentStackDto]?: AgentStackDto[G] extends object ? Partial<AgentStackDto[G]> : AgentStackDto[G];
};

/** A ready-made stack as the dashboard sees it: a name and a character, never the engine. */
export interface CatalogPreset { id: string; label: string; tagline: string; language: string }

export interface CatalogLanguage { code: string; label: string }

export interface CatalogSttModel {
  id: string;
  label: string;
  description: string;
  /** `null` means every language. */
  languages: string[] | null;
  multilingual: boolean;
  keyterms: boolean;
  turnDetection: 'model' | 'stt';
}

export interface CatalogLlmModel { id: string; label: string; description: string }

export interface CatalogTtsModel { id: string; label: string; languages: string[]; speedControl: boolean }

export interface CatalogVoice { descriptor: string; label: string; description: string; language: string }

export interface CatalogPipeline {
  id: PipelineKind;
  label: string;
  description: string;
  available: boolean;
  reason: string | null;
}

export interface AgentStackCatalogDto {
  languages: CatalogLanguage[];
  stt: CatalogSttModel[];
  llm: CatalogLlmModel[];
  ttsModels: CatalogTtsModel[];
  voices: CatalogVoice[];
  presets: CatalogPreset[];
  /** Regular expression source a custom voice descriptor must match. */
  customVoicePattern: string;
  pipelines: CatalogPipeline[];
  avatar: { available: boolean; reason: string };
  defaults: AgentStackDto;
}

/**
 * The owner's own description of the profile — the only input generation
 * reads. Owner-only: the public profile, the agent's context and the preview
 * never carry it. `text` is null until the owner writes one.
 */
export interface BriefDto {
  text: string | null;
}

/** Mirrors the API's `MIN_DESCRIPTION_LENGTH` — below it there is nothing to draft from. */
export const MIN_DESCRIPTION_LENGTH = 200;

/** Mirrors the API's `MAX_BRIEF_LENGTH`. */
export const MAX_DESCRIPTION_LENGTH = 8000;

export interface UpdateVisibilityDto {
  visibility: ProfileVisibility;
  protectedPassword?: string; // required when visibility = "protected", min 6 chars
}

// ─── Create / Update payloads ─────────────────────────────────────────────────

export interface CreateProfilePayload {
  username: string;
  identity: IdentityDto;
  visibility?: ProfileVisibility;
  protectedPassword?: string;
  works?: WorkEntryDto[];
  timeline?: TimelineEntryDto[];
  capabilities?: CapabilityEntryDto[];
  offerings?: OfferingEntryDto[];
  metrics?: MetricEntryDto[];
  testimonials?: TestimonialEntryDto[];
  team?: TeamMemberEntryDto[];
  media?: MediaEntryDto[];
  content?: ContentEntryDto[];
  social?: SocialDto;
  brief?: BriefDto;
  aiSettings?: AiSettingsDto;
}

export interface UpdateProfilePayload {
  identity?: UpdateIdentityDto;
  works?: WorkEntryDto[];
  timeline?: TimelineEntryDto[];
  capabilities?: CapabilityEntryDto[];
  offerings?: OfferingEntryDto[];
  metrics?: MetricEntryDto[];
  testimonials?: TestimonialEntryDto[];
  team?: TeamMemberEntryDto[];
  media?: MediaEntryDto[];
  content?: ContentEntryDto[];
  /** Merged field by field: send only what changed. */
  social?: Partial<SocialDto>;
  brief?: BriefDto;
  aiSettings?: AiSettingsDto;
  agentPersona?: UpdateAgentPersonaDto;
  agentStack?: UpdateAgentStackDto;
  visibility?: UpdateVisibilityDto;
}

// ─── Response shapes ──────────────────────────────────────────────────────────

export interface ResumeSection {
  url: string | null;
  parsedText: string | null;
}

export interface IdentitySection {
  entityType: EntityType;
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
  resume: ResumeSection;
}

export interface AiSettingsResponseDto {
  provider: LlmProvider;
  apiKeyConfigured: boolean;
  model: string | null;
  baseUrl: string | null;
}

export interface AgentPersonaResponseDto {
  agentName: string;
  tone: AgentTone;
  verbosity: AgentVerbosity;
  technicalDepth: AgentTechnicalDepth;
  /** What visitors say in a call is saved as text. They are told before they speak. */
  keepConversations: boolean;
}

/** Full profile record returned to the authenticated owner. */
export interface ProfileDataResponseDto {
  id: string;
  userId: string;
  username: string;
  visibility: ProfileVisibility;
  identity: IdentitySection;
  works: WorkEntryDto[];
  timeline: TimelineEntryDto[];
  capabilities: CapabilityEntryDto[];
  offerings: OfferingEntryDto[];
  metrics: MetricEntryDto[];
  testimonials: TestimonialEntryDto[];
  team: TeamMemberEntryDto[];
  media: MediaEntryDto[];
  content: ContentEntryDto[];
  social: SocialDto;
  brief: BriefDto;
  aiSettings: AiSettingsResponseDto;
  agentPersona: AgentPersonaResponseDto;
  agentStack: AgentStackDto;
  createdAt: string;
  updatedAt: string;
}

// ─── Username validation ──────────────────────────────────────────────────────

/**
 * Reserved slugs the server rejects as usernames.
 *
 * This list must stay in step with `RESERVED_USERNAMES` in the backend's
 * `profile.service.ts`, and must contain every top-level frontend route — a
 * username that shadows a route produces a profile nobody can ever open.
 * The server is the authority; `checkUsernameAvailability` is what the UI
 * trusts. This copy only exists to fail fast while typing.
 */
export const RESERVED_USERNAMES = new Set([
  'admin', 'api', 'auth', 'app', 'me', 'dashboard', 'login', 'register',
  'signup', 'logout', 'profile', 'user', 'users', 'health', 'static',
  'public', 'private', 'settings', 'support', 'help', 'about', 'contact',
  'terms', 'privacy',
  // Top-level routes in @routes/index — claimable until now, and permanently
  // unreachable if claimed.
  'onboarding', 'forgot-password', 'reset-password', 'verify-email',
]);

/** Result of the server-side availability check. */
export interface UsernameAvailabilityDto {
  available: boolean;
  reason: 'taken' | 'reserved' | 'invalid' | null;
}

// ─── Resume parsing ───────────────────────────────────────────────────────────

/**
 * Draft entries extracted from an uploaded resume.
 *
 * These are *candidates*, never writes. The server does not persist them — the
 * user reviews and confirms each one. A model's guess about someone's
 * employment history is not a fact until they say it is.
 */
export interface ResumeSuggestionsDto {
  identity: {
    tagline: string | null;
    bio: string | null;
    location: string | null;
    industry: string | null;
  } | null;
  capabilities: CapabilityEntryDto[];
  timeline: TimelineEntryDto[];
  // `date` is nullable here even though `WorkEntryDto.date` is required:
  // extraction never derives a work date, so the user fills it in before this
  // draft becomes a real entry.
  works: (Omit<WorkEntryDto, 'date'> & { date: string | null })[];
}

export interface ResumeUploadResponseDto {
  profile: ProfileDataResponseDto;
  /** `null` when extraction is unavailable or the PDF yielded no usable text. */
  suggestions: ResumeSuggestionsDto | null;
}

// ─── Owner-facing slide preview ────────────────────────────────────────────────

/**
 * What the agent says when it shows a slide. `summary` is one breath, spoken
 * on arrival; `detail` is held back until a visitor asks for more.
 *
 * Owner-facing only. The deck player shows `summary` as *What the agent will
 * say*; a visitor's screen never shows either, which is why `@typings/slides`
 * leaves it off the wire slide.
 */
export interface TalkTrack {
  summary: string;
  detail: string | null;
}

/**
 * One slide exactly as `GET /profiles/me/preview` and `GET /agent/context/:username`
 * both serve it — see `@typings/slides` for the payload shapes per `template`
 * and the renderer that routes on it.
 */
export interface PreviewSlideDto {
  id: string;
  template: string;
  title: string;
  payload: unknown;
  talkTrack: TalkTrack;
}

/** Exactly what the voice agent would narrate for this profile right now. */
export interface ProfilePreviewDto {
  username: string;
  persona: Omit<AgentPersonaResponseDto, 'keepConversations'>;
  slides: PreviewSlideDto[];
}

// ─── Generation: one description → a draft of every section ──────────────────
// Mirrors portvilla-BE `src/profile/generation/generation.types.ts` and
// `dto/profile-draft-response.dto.ts`. The endpoint writes nothing: the owner
// accepts a draft by sending the chosen sections back through `PATCH /profiles/me`.

/** The sections a description can produce, in the API's order. `media` is never generated. */
export const GENERATED_SECTIONS = [
  'identity',
  'capabilities',
  'timeline',
  'works',
  'offerings',
  'metrics',
  'testimonials',
  'team',
  'content',
  'social',
] as const;

export type GeneratedSection = (typeof GENERATED_SECTIONS)[number];

/** Every knowledge section the deck can project: the generated ones plus `media`. */
export type ProfileSection = GeneratedSection | 'media';

/**
 * `generated`: entries survived. `empty`: the description held no material,
 * which is a correct answer. `failed`: the call or the parse failed.
 */
export type SectionStatus = 'generated' | 'empty' | 'failed';

export type DraftWarningCode =
  | 'INVALID_ENTRY'
  | 'UNGROUNDED_URL'
  | 'UNGROUNDED_QUOTE'
  | 'UNGROUNDED_METRIC'
  | 'UNDATED_WORK'
  | 'CAPPED'
  | 'DUPLICATE'
  | 'SECTION_FAILED'
  | 'PARSE_FAILED';

/** Something the draft left out, written for the owner to read. */
export interface DraftWarning {
  section: GeneratedSection;
  code: DraftWarningCode;
  message: string;
}

/**
 * What one generation cost. Counts only. The three input counts are disjoint:
 * full-rate input, the fan-out's cache reads, and the warm call's cache write.
 */
export interface GenerationUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheWriteInputTokens: number;
  calls: number;
  durationMs: number;
}

/**
 * Exactly a `PATCH /profiles/me` body. A section with nothing found is
 * **absent**, never `[]` — an empty array through PATCH would delete what the
 * owner already has.
 */
export type ProfileDraft = Pick<UpdateProfilePayload, GeneratedSection>;

export interface GenerateProfilePayload {
  /** {@link MIN_DESCRIPTION_LENGTH}–{@link MAX_DESCRIPTION_LENGTH} characters. */
  description: string;
}

export interface ProfileDraftResponseDto {
  draft: ProfileDraft;
  /** The deck the draft would produce, from the projector the agent reads. */
  preview: { slides: PreviewSlideDto[] };
  sections: Record<GeneratedSection, SectionStatus>;
  warnings: DraftWarning[];
  usage: GenerationUsage;
}

// ─── Public profile (anonymous view) ──────────────────────────────────────────

/** Identity as an anonymous visitor sees it — no resume. */
export interface PublicIdentityDto {
  entityType: EntityType;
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
 * The allowlisted public profile. Mirrors the backend's
 * PublicProfileResponseDto — no aiSettings, no resume, no email/phone.
 */
export interface PublicProfileDto {
  username: string;
  visibility: ProfileVisibility;
  identity: PublicIdentityDto;
  works: WorkEntryDto[];
  timeline: TimelineEntryDto[];
  capabilities: CapabilityEntryDto[];
  offerings: OfferingEntryDto[];
  metrics: MetricEntryDto[];
  testimonials: TestimonialEntryDto[];
  team: TeamMemberEntryDto[];
  media: MediaEntryDto[];
  content: ContentEntryDto[];
  social: { links: { platform: string; url: string; label: string | null }[]; calendarUrl: string | null };
  agentName: string;
  /** What is said in a call is saved as text for the owner. */
  keepsConversations: boolean;
}

// ─── Session activity ─────────────────────────────────────────────────────────

export interface SessionActivityDto {
  totals: { conversations: number; totalDurationSec: number; avgDurationSec: number | null };
  last7d: { conversations: number; deltaVsPrior7d: number };
  recent: {
    id: string;
    startedAt: string;
    durationSec: number | null;
    status: 'pending' | 'active' | 'ended';
    type: 'guest' | 'user';
  }[];
  daily: { date: string; count: number }[];
}

export const USERNAME_REGEX = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export interface UsernameValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Validate a username client-side before sending it to the server.
 * Returns a result with the validation outcome and error reason.
 */
export function validateUsername(username: string): UsernameValidationResult {
  const trimmed = username.trim().toLowerCase();

  if (trimmed.length < 3) {
    return { valid: false, reason: 'The address must be at least 3 characters.' };
  }
  if (trimmed.length > 30) {
    return { valid: false, reason: 'The address must be at most 30 characters.' };
  }
  if (!/^[a-z0-9]/.test(trimmed)) {
    return { valid: false, reason: 'The address must start with a lowercase letter or number.' };
  }
  if (!/[a-z0-9]$/.test(trimmed)) {
    return { valid: false, reason: 'The address must end with a lowercase letter or number.' };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return { valid: false, reason: 'The address may only contain lowercase letters, numbers, and hyphens.' };
  }
  if (RESERVED_USERNAMES.has(trimmed)) {
    return { valid: false, reason: 'This username is reserved and cannot be used.' };
  }

  return { valid: true };
}

/**
 * Sanitise a username input in real-time (while the user is typing).
 * Strips invalid characters, lowercases, and prevents leading/trailing hyphens.
 */
export function sanitiseUsernameInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s_.]+/g, '-')       // "jane doe" and "jane_doe" mean "jane-doe"
    .replace(/[^a-z0-9-]/g, '')    // strip invalid chars
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '');            // strip leading hyphens
  // A trailing hyphen stays: this runs on every keystroke, and "jane-" is how
  // everyone types "jane-doe". `validateUsername` reports one left at the end.
}
