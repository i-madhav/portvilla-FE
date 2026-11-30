import { useMemo, useState } from 'react';
import type { AgentSpeakingSpeed } from '@typings/profileApi';
import { InputField, Segmented } from '@shared-components/ui';
import { SPEED_LABELS, toOptions } from '@app/lib/profile/options';
import { EditableSection } from '../../components/EditableSection';
import { EditActions } from '../../components/EditActions';
import { KeyValue, KeyValueList } from '../../components/KeyValue';
import { useSectionForm } from '../../hooks/useSectionForm';
import { findVoice, isCustomVoice, languageLabel, voiceLabel, voiceModel, voicesFor } from '../../lib/agentStack';
import type { StackCardProps, StackEditProps } from './types';

const SPEED_OPTIONS = toOptions(SPEED_LABELS);
const CUSTOM_MODEL = 'cartesia/sonic-3';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Which voice speaks, and how fast. */
export function VoiceCard(props: StackCardProps) {
  const { stack, catalog } = props;
  const voice = findVoice(catalog, stack.tts.voice);
  const model = voiceModel(catalog, stack.tts.voice);
  return (
    <EditableSection
      title="Voice"
      description="The voice visitors hear. Every voice here can speak your primary language."
      view={
        <KeyValueList>
          <KeyValue label="Voice" value={voiceLabel(catalog, stack.tts.voice)} />
          <KeyValue label="Character" value={voice?.description ?? null} />
          <KeyValue label="Pace" value={model?.speedControl ? SPEED_LABELS[stack.tts.speed] : 'Fixed by this voice'} />
        </KeyValueList>
      }
      edit={({ done }) => <VoiceEdit {...props} done={done} />}
    />
  );
}

function VoiceEdit({ stack, catalog, save, done }: StackEditProps) {
  const [voice, setVoice] = useState(stack.tts.voice);
  const [speed, setSpeed] = useState<AgentSpeakingSpeed>(stack.tts.speed);
  const [customId, setCustomId] = useState(() =>
    isCustomVoice(catalog, stack.tts.voice) ? stack.tts.voice.slice(CUSTOM_MODEL.length + 1) : '',
  );
  const form = useSectionForm(save, done);

  const primary = stack.language.primary;
  const voices = useMemo(() => voicesFor(catalog, primary), [catalog, primary]);
  const model = voiceModel(catalog, voice);
  const customTrimmed = customId.trim();
  const customValid = customTrimmed === '' || UUID.test(customTrimmed);
  const usingCustom = customTrimmed !== '' && voice === `${CUSTOM_MODEL}:${customTrimmed.toLowerCase()}`;

  const pickCustom = (raw: string) => {
    setCustomId(raw);
    const id = raw.trim().toLowerCase();
    if (UUID.test(id)) setVoice(`${CUSTOM_MODEL}:${id}`);
  };

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => (customValid ? { agentStack: { tts: { voice, speed } } } : null))}
    >
      <div className="pv-field-chrome">
        <span className="pv-label">Voices for {languageLabel(catalog, primary)}</span>
        <div className="pv-options pv-voice-options" role="radiogroup" aria-label="Voice">
          {voices.map((option) => {
            const provider = voiceModel(catalog, option.descriptor)?.label;
            const selected = voice === option.descriptor;
            return (
              <label key={option.descriptor} className="pv-option" data-selected={selected ? 'true' : 'false'}>
                <input
                  type="radio"
                  name="voice"
                  value={option.descriptor}
                  checked={selected}
                  onChange={() => { setVoice(option.descriptor); setCustomId(''); }}
                />
                <span className="pv-option-copy">
                  <span className="pv-body">{option.label}</span>
                  <span className="pv-small">{option.description}</span>
                  <span className="pv-small">{provider} · {option.language}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <InputField
        label="Cartesia library voice"
        optional
        placeholder="Paste a voice ID from play.cartesia.ai/voices"
        hint={usingCustom ? 'This custom voice will be used.' : 'Any public Cartesia voice works — paste its ID and it replaces the choice above.'}
        error={customValid ? null : 'That does not look like a Cartesia voice ID.'}
        value={customId}
        onChange={(event) => pickCustom(event.target.value)}
        spellCheck={false}
        autoComplete="off"
      />

      {model?.speedControl ? (
        <div className="pv-field-chrome">
          <Segmented label="Pace" options={SPEED_OPTIONS} value={speed} onChange={setSpeed} />
        </div>
      ) : (
        <p className="pv-field-hint">This voice speaks at one pace; the speed setting applies to Cartesia voices.</p>
      )}

      <EditActions onCancel={done} saving={form.saving} disabled={!customValid} />
    </form>
  );
}
