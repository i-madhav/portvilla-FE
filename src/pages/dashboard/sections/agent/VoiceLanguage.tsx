import { useState } from 'react';
import { ListenMode, ReplyLanguage, type AgentStackCatalogDto, type AgentStackDto, type UpdateAgentStackDto } from '@typings/profileApi';
import { Notice, Segmented, SelectField, SettingRow, SettingsGroup } from '@shared-components/ui';
import { LISTEN_COPY, LISTEN_LABELS, REPLY_COPY, REPLY_LABELS, toOptions } from '@app/lib/profile/options';
import { coerceReply, findPreset, languageLabel, reconcileLanguage, sttFor, sttLabel } from '../../lib/agentStack';
import type { VoiceChange } from './VoiceChange';

const LISTEN_OPTIONS = toOptions(LISTEN_LABELS);
const REPLY_OPTIONS = toOptions(REPLY_LABELS);

/** Without the list of options only understanding and replying can be changed. */
export function VoiceLanguage({ stack, catalog, change }: {
  stack: AgentStackDto;
  catalog: AgentStackCatalogDto | undefined;
  change: VoiceChange;
}) {
  const { primary, listen, reply } = stack.language;
  /** What the last change moved besides what was asked; stays until the next one. */
  const [notes, setNotes] = useState<string[]>([]);
  const [refused, setRefused] = useState(false);

  const apply = async (title: string, patch: UpdateAgentStackDto, moved: string[]) => {
    const preset = catalog && findPreset(catalog, stack.preset);
    const detaches = preset && (patch.tts || patch.stt);
    setNotes(detaches ? [...moved, `${preset.label} no longer applies as it is, so this is now your own setup.`] : moved);
    setRefused(false);
    if (!(await change(title, patch, () => setNotes([])))) setNotes([]);
  };

  const changePrimary = (next: string) => {
    if (!catalog) return;
    const { patch, notes: moved } = reconcileLanguage(catalog, stack, next);
    void apply(`Language changed to ${languageLabel(catalog, next)}`, patch, moved);
  };

  const changeListen = (next: ListenMode) => {
    if (next === listen) return;
    const patch: UpdateAgentStackDto = { language: { listen: next, reply: coerceReply(next, reply) } };
    const moved: string[] = [];
    if (next === ListenMode.Multilingual && catalog?.stt.find((m) => m.id === stack.stt.model)?.multilingual === false) {
      const fallback = sttFor(catalog, primary, next)[0];
      if (fallback) {
        patch.stt = { model: fallback.id };
        moved.push(`${sttLabel(catalog, stack.stt.model)} understands one language at a time, so listening switches to ${fallback.label}.`);
      }
    }
    if (coerceReply(next, reply) !== reply) moved.push('Replies are now in your language, because only that language is understood.');
    void apply(`Understands: ${LISTEN_LABELS[next].toLowerCase()}`, patch, moved);
  };

  const changeReply = (next: ReplyLanguage) => {
    if (next === reply) return;
    if (coerceReply(listen, next) !== next) {
      setRefused(true);
      return;
    }
    void apply(`Replies in ${REPLY_LABELS[next].toLowerCase()}`, { language: { reply: next } }, []);
  };

  return (
    <SettingsGroup title="Language">
      <SettingRow label="Primary language" description="The language your agent speaks by default.">
        {catalog ? (
          <SelectField
            label="Primary language"
            hideLabel
            options={catalog.languages.map((l) => ({ value: l.code, label: l.label }))}
            value={primary}
            onChange={changePrimary}
          />
        ) : (
          <p className="pv-settings-note">Shows when the options above load.</p>
        )}
        {notes.map((note) => <Notice key={note}>{note}</Notice>)}
      </SettingRow>
      <SettingRow label="Understands" description={LISTEN_COPY[listen]}>
        <div><Segmented label="Understands" options={LISTEN_OPTIONS} value={listen} onChange={changeListen} /></div>
      </SettingRow>
      <SettingRow
        label="Replies in"
        description={listen === ListenMode.Primary
          ? 'With one language understood, replies are always in that language.'
          : REPLY_COPY[reply]}
      >
        <div><Segmented label="Replies in" options={REPLY_OPTIONS} value={coerceReply(listen, reply)} onChange={changeReply} /></div>
        {refused && listen === ListenMode.Primary ? (
          <Notice>To reply in the visitor’s language, first set Understands to {LISTEN_LABELS.multilingual.toLowerCase()}.</Notice>
        ) : null}
      </SettingRow>
    </SettingsGroup>
  );
}
