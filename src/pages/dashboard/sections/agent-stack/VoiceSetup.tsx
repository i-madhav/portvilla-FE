import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CatalogPreset } from '@typings/profileApi';
import { Button, Chip, Icon, Notice, Panel } from '@shared-components/ui';
import { useDirtyReporter } from '../../hooks/useDirtyReporter';
import { findPreset, languageLabel, presetPreviewUrl } from '../../lib/agentStack';
import type { StackCardProps } from './types';

export type StackMode = 'preset' | 'custom';

interface VoiceSetupProps extends StackCardProps {
  mode: StackMode;
  onModeChange: (mode: StackMode) => void;
}

/**
 * The first decision about the agent's voice: ready-made or custom.
 *
 * Nothing here hides behind an Edit button. The two ways in are large tiles;
 * the characters are always visible in ready-made mode with their own Play
 * control, so hearing a voice costs one click, and choosing one costs two.
 * The saved state is always marked "Current", so the owner never has to
 * remember what they picked last time.
 */
export function VoiceSetup({ stack, catalog, save, mode, onModeChange }: VoiceSetupProps) {
  const savedMode: StackMode = stack.preset === null ? 'custom' : 'preset';
  const savedPreset = findPreset(catalog, stack.preset);
  const headingId = useId();
  const tilesLabelId = useId();

  return (
    <Panel as="section" aria-labelledby={headingId}>
      <header className="pv-editor-head">
        <div className="pv-section-head-copy">
          <h3 className="pv-h3" id={headingId}>Voice setup</h3>
          <p className="pv-small" id={tilesLabelId}>How do you want to choose what your agent sounds like?</p>
        </div>
      </header>

      <div className="pv-mode-tiles" role="radiogroup" aria-labelledby={tilesLabelId}>
        <ModeTile
          value="preset"
          current={savedMode === 'preset'}
          selected={mode === 'preset'}
          icon="spark"
          title="Ready-made"
          body="Pick a character and press play. We choose the voice, the models and the pacing behind it."
          onSelect={onModeChange}
        />
        <ModeTile
          value="custom"
          current={savedMode === 'custom'}
          selected={mode === 'custom'}
          icon="settings"
          title="Custom"
          body="Choose the voice, the models and the turn-taking yourself, card by card."
          onSelect={onModeChange}
        />
      </div>

      {mode === 'preset' ? (
        <CharacterPicker stack={stack} catalog={catalog} save={save} savedPreset={savedPreset} />
      ) : savedPreset ? (
        <CustomHandoff presetLabel={savedPreset.label} save={save} />
      ) : (
        <p className="pv-field-hint pv-voice-setup-foot">
          Your setup is your own. Use the Language, Voice, Models and Conversation flow cards below.
        </p>
      )}
    </Panel>
  );
}

// ─── Mode tiles ───────────────────────────────────────────────────────────────

function ModeTile({ value, current, selected, icon, title, body, onSelect }: {
  value: StackMode;
  current: boolean;
  selected: boolean;
  icon: 'spark' | 'settings';
  title: string;
  body: string;
  onSelect: (mode: StackMode) => void;
}) {
  return (
    <label className="pv-option pv-mode-tile" data-selected={selected ? 'true' : 'false'}>
      <input type="radio" name="voice-setup-mode" value={value} checked={selected} onChange={() => onSelect(value)} />
      <span className="pv-mode-tile-icon" aria-hidden="true"><Icon name={icon} /></span>
      <span className="pv-option-copy">
        <span className="pv-mode-tile-title">
          <span className="pv-body pv-strong">{title}</span>
          {current ? <Chip tone="live" icon="check">Current</Chip> : null}
        </span>
        <span className="pv-small">{body}</span>
      </span>
    </label>
  );
}

// ─── Ready-made: characters ───────────────────────────────────────────────────

function CharacterPicker({ stack, catalog, save, savedPreset }: StackCardProps & { savedPreset: CatalogPreset | undefined }) {
  const [selected, setSelected] = useState<string>(savedPreset?.id ?? catalog.presets[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const player = usePreviewPlayer();
  const groupId = useId();

  // A saved change arrives as new props; follow it so "Current" and the
  // selection agree again without a reload.
  useEffect(() => {
    if (savedPreset) setSelected(savedPreset.id);
  }, [savedPreset]);

  const dirty = selected !== '' && selected !== (savedPreset?.id ?? null);
  useDirtyReporter('Voice setup', dirty);

  const chosen = findPreset(catalog, selected);
  const languageNote = languageLabel(catalog, stack.language.primary);

  const use = async () => {
    if (!chosen || saving) return;
    setSaving(true);
    try {
      player.stop();
      await save({ agentStack: { preset: chosen.id } });
    } catch {
      // The mutation hook owns the error toast.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pv-characters-block">
      <div className="pv-characters-head">
        <span className="pv-label" id={groupId}>Characters</span>
        <span className="pv-small">Each one speaks {languageNote} and follows a visitor who switches language.</span>
      </div>

      <div className="pv-characters" role="radiogroup" aria-labelledby={groupId}>
        {catalog.presets.map((option) => {
          const isSelected = selected === option.id;
          const isCurrent = savedPreset?.id === option.id;
          const isPlaying = player.playing === option.id;
          const failed = player.failed.has(option.id);
          return (
            <div key={option.id} className="pv-character" data-selected={isSelected ? 'true' : 'false'} data-playing={isPlaying ? 'true' : 'false'}>
              <label className="pv-character-pick">
                <input type="radio" name="character" value={option.id} checked={isSelected} onChange={() => setSelected(option.id)} />
                <span className="pv-option-copy">
                  <span className="pv-mode-tile-title">
                    <span className="pv-body pv-strong">{option.label}</span>
                    {isCurrent ? <Chip tone="live" icon="check">Current</Chip> : null}
                  </span>
                  <span className="pv-small">{option.tagline}</span>
                </span>
              </label>

              <div className="pv-character-actions">
                <Button
                  size="md"
                  icon={isPlaying ? 'pause' : 'play'}
                  aria-pressed={isPlaying}
                  aria-label={isPlaying ? `Stop ${option.label} preview` : `Play ${option.label} preview`}
                  disabled={failed}
                  onClick={() => player.toggle(option.id)}
                >
                  {isPlaying ? 'Stop' : failed ? 'No preview' : 'Play'}
                </Button>
                <span className="pv-character-progress" aria-hidden="true">
                  <span style={{ width: `${isPlaying ? Math.round(player.progress * 100) : 0}%` }} />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pv-voice-setup-foot">
        <p className="pv-small pv-voice-setup-status" role="status">
          {!chosen
            ? 'Pick a character to continue.'
            : dirty
              ? savedPreset
                ? `Replaces ${savedPreset.label}. Your language and recognised terms stay as they are.`
                : 'Replaces your custom voice, models and pacing. Your language and recognised terms stay as they are.'
              : `${chosen.label} is what visitors hear today.`}
        </p>
        <div className="pv-form-actions">
          {dirty && savedPreset ? (
            <Button onClick={() => setSelected(savedPreset.id)} disabled={saving}>Keep {savedPreset.label}</Button>
          ) : null}
          <Button variant="primary" icon="check" loading={saving} disabled={!dirty || !chosen} onClick={() => void use()}>
            {chosen ? `Use ${chosen.label}` : 'Use this character'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Custom while a preset is still saved ─────────────────────────────────────

function CustomHandoff({ presetLabel, save }: { presetLabel: string; save: StackCardProps['save'] }) {
  const [saving, setSaving] = useState(false);
  const detach = async () => {
    setSaving(true);
    try {
      await save({ agentStack: { preset: null } });
    } catch {
      // The mutation hook owns the error toast.
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="pv-voice-setup-foot">
      <Notice>
        Visitors still hear <strong>{presetLabel}</strong>. Editing any card below turns it into your own setup, starting from
        {' '}{presetLabel}’s choices.
      </Notice>
      <div className="pv-form-actions" data-align="start">
        <Button icon="settings" loading={saving} onClick={() => void detach()}>Make it custom now</Button>
      </div>
    </div>
  );
}

// ─── Preview player ───────────────────────────────────────────────────────────

/**
 * One <audio> element for the whole picker: starting a preview stops the one
 * that was playing, and leaving the picker stops everything. Progress is read
 * off the element so the card can show how much of the clip is left; a clip
 * that fails to load is remembered so its button says so instead of going silent.
 */
function usePreviewPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;
    const onTime = () => setProgress(audio.duration > 0 ? audio.currentTime / audio.duration : 0);
    const onEnded = () => { setPlaying(null); setProgress(0); };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
      audio.removeAttribute('src');
      audioRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    setPlaying(null);
    setProgress(0);
  }, []);

  const toggle = useCallback((id: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing === id) { stop(); return; }
    audio.pause();
    audio.src = presetPreviewUrl(id);
    setProgress(0);
    const fail = () => {
      setPlaying(null);
      setFailed((prev) => new Set(prev).add(id));
    };
    audio.onerror = fail;
    void audio.play().then(() => setPlaying(id), fail);
  }, [playing, stop]);

  return { playing, progress, failed, toggle, stop };
}
