import type { AgentStackCatalogDto, AgentStackDto } from '@typings/profileApi';
import { Button, Icon, Tag } from '@shared-components/ui';
import { languageLabel, voicesFor } from '../../lib/agentStack';
import type { VoiceChange } from './VoiceChange';
import { useVoicePreview } from './VoicePreview';
import { VoiceOwn } from './VoiceOwn';

/** The ready-made voices, then "Choose your own voice" as the last one. */
export function VoiceChoices({ stack, catalog, change, ownOpen, onToggleOwn }: {
  stack: AgentStackDto;
  catalog: AgentStackCatalogDto;
  change: VoiceChange;
  ownOpen: boolean;
  onToggleOwn: () => void;
}) {
  const player = useVoicePreview();
  const { primary } = stack.language;
  const otherLanguage = catalog.presets.find((preset) => preset.language !== primary);

  return (
    <>
      <ul className="pv-voice-list">
        {catalog.presets.map((preset) => {
          const current = stack.preset === preset.id;
          const playing = player.playing === preset.id;
          const failed = player.failed === preset.id;
          return (
            <li key={preset.id} className="pv-voice-row" data-selected={current}>
              <button
                type="button"
                className="pv-voice-pick pv-focusable"
                aria-pressed={current}
                onClick={() => { if (!current) void change(`Voice changed to ${preset.label}`, { preset: preset.id }); }}
              >
                <span className="pv-voice-mark" aria-hidden="true">{current ? <Icon name="check" size="sm" /> : null}</span>
                <span className="pv-voice-copy">
                  <span className="pv-voice-name">{preset.label} {current ? <Tag tone="accent">In use</Tag> : null}</span>
                  <span className="pv-settings-note">{preset.tagline}</span>
                  {failed ? <span className="pv-field-error" role="alert">The sample didn’t play. Press Play to try again.</span> : null}
                </span>
              </button>
              <Button
                size="sm"
                icon={playing ? 'pause' : 'play'}
                aria-label={playing ? `Stop ${preset.label} sample` : `Play ${preset.label} sample`}
                onClick={() => player.toggle(preset.id)}
              >
                {playing ? 'Stop' : 'Play'}
              </Button>
            </li>
          );
        })}
        {otherLanguage ? (
          <li className="pv-voice-row pv-voice-foot">
            <p className="pv-settings-note">
              Samples are in {languageLabel(catalog, otherLanguage.language)}. Your agent speaks {languageLabel(catalog, primary)}.
            </p>
          </li>
        ) : null}
        <li className="pv-voice-row" data-selected={stack.preset === null}>
          <button type="button" className="pv-voice-pick pv-focusable" aria-expanded={ownOpen} onClick={onToggleOwn}>
            <span className="pv-voice-mark" aria-hidden="true"><Icon name={ownOpen ? 'chevron-up' : 'chevron-down'} size="sm" /></span>
            <span className="pv-voice-copy">
              <span className="pv-voice-name">Choose your own voice {stack.preset === null ? <Tag tone="accent">In use</Tag> : null}</span>
              <span className="pv-settings-note">{voicesFor(catalog, primary).length} voices, speaking speed, or a Cartesia voice ID.</span>
            </span>
          </button>
        </li>
      </ul>
      {ownOpen ? <VoiceOwn stack={stack} catalog={catalog} change={change} /> : null}
    </>
  );
}
