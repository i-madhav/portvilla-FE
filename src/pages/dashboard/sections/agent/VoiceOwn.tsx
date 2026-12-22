import { useState } from 'react';
import type { AgentStackCatalogDto, AgentStackDto } from '@typings/profileApi';
import { InputField, Segmented, SettingRow } from '@shared-components/ui';
import { SPEED_LABELS, toOptions } from '@app/lib/profile/options';
import { useDirtyReporter } from '../../hooks/useDirtyReporter';
import { isCustomVoice, languageLabel, voiceLabel, voiceModel, voicesFor } from '../../lib/agentStack';
import type { VoiceChange } from './VoiceChange';

const SPEED_OPTIONS = toOptions(SPEED_LABELS);
/** Pasted library voices are Cartesia ones; `customVoicePattern` accepts no other. */
const LIBRARY_MODEL = 'cartesia/sonic-3';

/** Any voice, its speed, or one pasted from Cartesia's library. Opening it changes nothing. */
export function VoiceOwn({ stack, catalog, change }: {
  stack: AgentStackDto;
  catalog: AgentStackCatalogDto;
  change: VoiceChange;
}) {
  const { voice: current, speed } = stack.tts;
  const saved = isCustomVoice(catalog, current) ? current.slice(LIBRARY_MODEL.length + 1) : '';
  // `null` until typed in, so the field follows the saved voice.
  const [typed, setTyped] = useState<string | null>(null);
  const [left, setLeft] = useState(false);
  const libraryId = typed ?? saved;

  const descriptorOf = (raw: string) => `${LIBRARY_MODEL}:${raw.trim().toLowerCase()}`;
  const pending = typed !== null && typed.trim() !== '' && descriptorOf(typed) !== current;
  const valid = isCustomVoice(catalog, descriptorOf(libraryId));
  useDirtyReporter('Cartesia voice ID', pending);

  const pickVoice = (voice: string) =>
    change(`Voice changed to ${voiceLabel(catalog, voice)}`, { preset: null, tts: { voice } });

  const submit = async (raw: string) => {
    const voice = descriptorOf(raw);
    if (voice === current || !isCustomVoice(catalog, voice)) return;
    // Saved: let go of the text so the field follows whatever is chosen next.
    if (await pickVoice(voice)) setTyped(null);
  };

  const type = (raw: string) => {
    setTyped(raw);
    setLeft(false);
    void submit(raw);
  };

  const invalid = pending && !valid && (left || libraryId.trim().length >= 36);

  return (
    <div className="pv-voice-own">
      <SettingRow
        stacked
        label="Voice"
        description={`Voices that speak ${languageLabel(catalog, stack.language.primary)}. Only the ready-made voices have samples; try these in a test call.`}
      >
        <div className="pv-voice-grid" role="group" aria-label="Voice">
          {voicesFor(catalog, stack.language.primary).map((voice) => {
            const selected = stack.preset === null && current === voice.descriptor;
            return (
              <button
                key={voice.descriptor}
                type="button"
                className="pv-voice-card pv-focusable"
                aria-pressed={selected}
                onClick={() => { setTyped(null); if (!selected) void pickVoice(voice.descriptor); }}
              >
                <span className="pv-voice-name">{voice.label}</span>
                <span className="pv-settings-note">{voice.description}</span>
                <span className="pv-settings-note">{voiceModel(catalog, voice.descriptor)?.label} · {voice.language}</span>
              </button>
            );
          })}
        </div>
      </SettingRow>

      <SettingRow
        label="Speaking speed"
        description={voiceModel(catalog, current)?.speedControl
          ? `For ${voiceLabel(catalog, current)}.`
          : `${voiceLabel(catalog, current)} speaks at one speed. Cartesia voices can be slower or faster.`}
      >
        {voiceModel(catalog, current)?.speedControl ? (
          <div>
            <Segmented
              label="Speaking speed"
              options={SPEED_OPTIONS}
              value={speed}
              onChange={(next) => {
                if (next !== speed) void change(`Speed set to ${SPEED_LABELS[next].toLowerCase()}`, { preset: null, tts: { speed: next } });
              }}
            />
          </div>
        ) : null}
      </SettingRow>

      <SettingRow label="Cartesia voice ID" description="Any public voice from play.cartesia.ai/voices. It is used as soon as the whole ID is in.">
        <InputField
          label="Cartesia voice ID"
          hideLabel
          placeholder="Paste a voice ID"
          value={libraryId}
          onChange={(event) => type(event.target.value)}
          onBlur={() => { setLeft(true); if (!pending) setTyped(null); }}
          onKeyDown={(event) => { if (event.key === 'Enter') { setLeft(true); void submit(libraryId); } }}
          error={invalid ? 'That does not look like a Cartesia voice ID, so the voice has not changed.' : null}
          hint={pending && valid ? 'Not saved yet. Press Enter to try again.' : saved && !pending ? 'This voice is in use.' : undefined}
          spellCheck={false}
          autoComplete="off"
        />
      </SettingRow>
    </div>
  );
}
