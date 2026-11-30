import type {
  AgentStackCatalogDto,
  AgentStackDto,
  CatalogPreset,
  CatalogSttModel,
  CatalogTtsModel,
  CatalogVoice,
  ListenMode,
  UpdateAgentStackDto,
} from '@typings/profileApi';
import { ListenMode as Listen, ReplyLanguage as Reply } from '@typings/profileApi';

// ─────────────────────────────────────────────────────────────────────────────
// Pure lookups over the catalog the Configuration cards render from. The BE
// validates the same rules on save; these exist so the owner is steered before
// a request, not corrected after one.
// ─────────────────────────────────────────────────────────────────────────────

const modelOf = (descriptor: string): string => descriptor.slice(0, Math.max(0, descriptor.indexOf(':')));

export function languageLabel(catalog: AgentStackCatalogDto, code: string): string {
  return catalog.languages.find((l) => l.code === code)?.label ?? code;
}

export function findPreset(catalog: AgentStackCatalogDto, id: string | null): CatalogPreset | undefined {
  return id === null ? undefined : catalog.presets.find((p) => p.id === id);
}

/**
 * Preview clips are rendered offline and shipped with the app under
 * `public/agent-previews/` — see the agent repo's `render_preset_previews.py`.
 * The URL is a convention on the preset id, so the catalog carries no URLs.
 */
export const presetPreviewUrl = (id: string): string => `/agent-previews/${id}.wav`;

export function findVoice(catalog: AgentStackCatalogDto, descriptor: string): CatalogVoice | undefined {
  return catalog.voices.find((v) => v.descriptor === descriptor);
}

export function voiceModel(catalog: AgentStackCatalogDto, descriptor: string): CatalogTtsModel | undefined {
  return catalog.ttsModels.find((m) => m.id === modelOf(descriptor));
}

export function isCustomVoice(catalog: AgentStackCatalogDto, descriptor: string): boolean {
  return !findVoice(catalog, descriptor) && new RegExp(catalog.customVoicePattern).test(descriptor);
}

/** What the overview shows for the voice: the character's name on a preset, the engine voice otherwise. */
export function stackVoiceSummary(catalog: AgentStackCatalogDto, stack: AgentStackDto): string {
  const preset = findPreset(catalog, stack.preset);
  return preset ? `${preset.label} (ready-made)` : voiceLabel(catalog, stack.tts.voice);
}

/** "Jacqueline · Cartesia Sonic 3", or a plain note for a pasted library voice. */
export function voiceLabel(catalog: AgentStackCatalogDto, descriptor: string): string {
  const voice = findVoice(catalog, descriptor);
  const model = voiceModel(catalog, descriptor);
  if (voice) return model ? `${voice.label} · ${model.label}` : voice.label;
  return model ? `Custom ${model.label} voice` : descriptor;
}

/** Voices whose model speaks `primary`, the ones recorded in that language first. */
export function voicesFor(catalog: AgentStackCatalogDto, primary: string): CatalogVoice[] {
  return catalog.voices
    .filter((v) => voiceModel(catalog, v.descriptor)?.languages.includes(primary))
    .sort((a, b) => Number(b.language.startsWith(primary)) - Number(a.language.startsWith(primary)));
}

export const sttHears = (model: CatalogSttModel, primary: string): boolean =>
  model.languages === null || model.languages.includes(primary);

/** Listening models that hear `primary` and, if asked, can detect any language. */
export function sttFor(catalog: AgentStackCatalogDto, primary: string, listen: ListenMode): CatalogSttModel[] {
  return catalog.stt.filter((m) => sttHears(m, primary) && (listen !== Listen.Multilingual || m.multilingual));
}

export function sttLabel(catalog: AgentStackCatalogDto, id: string): string {
  return catalog.stt.find((m) => m.id === id)?.label ?? id;
}

export function llmLabel(catalog: AgentStackCatalogDto, id: string): string {
  return catalog.llm.find((m) => m.id === id)?.label ?? id;
}

export interface LanguageChange {
  patch: UpdateAgentStackDto;
  /** What else had to move so the new language works, in the owner's words. */
  notes: string[];
}

/**
 * Switching the primary language can strand the current voice or listening
 * model. Rather than refusing (which would send the owner to another card to
 * fix something they have not broken yet), the change carries the substitutions
 * with it and says so.
 */
export function reconcileLanguage(catalog: AgentStackCatalogDto, stack: AgentStackDto, primary: string): LanguageChange {
  const notes: string[] = [];
  const patch: UpdateAgentStackDto = { language: { primary } };
  const label = languageLabel(catalog, primary);

  const currentVoiceModel = voiceModel(catalog, stack.tts.voice);
  if (!currentVoiceModel || !currentVoiceModel.languages.includes(primary)) {
    const fallback = voicesFor(catalog, primary)[0] ?? findVoice(catalog, catalog.defaults.tts.voice);
    if (fallback) {
      patch.tts = { voice: fallback.descriptor };
      notes.push(`${voiceLabel(catalog, stack.tts.voice)} cannot speak ${label}, so the agent will use ${voiceLabel(catalog, fallback.descriptor)}.`);
    }
  }

  const currentStt = catalog.stt.find((m) => m.id === stack.stt.model);
  if (!currentStt || !sttHears(currentStt, primary)) {
    const fallback = sttFor(catalog, primary, stack.language.listen)[0];
    if (fallback) {
      patch.stt = { model: fallback.id };
      notes.push(`${sttLabel(catalog, stack.stt.model)} does not understand ${label}, so listening switches to ${fallback.label}.`);
    }
  }

  return { patch, notes };
}

/** Replying in the visitor's language is meaningless without multilingual listening. */
export function coerceReply(listen: ListenMode, reply: AgentStackDto['language']['reply']) {
  return listen === Listen.Primary ? Reply.Primary : reply;
}
