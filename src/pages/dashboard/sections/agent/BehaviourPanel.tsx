import { useState } from 'react';
import type { AgentPersonaResponseDto, AgentTechnicalDepth, AgentTone, AgentVerbosity } from '@typings/profileApi';
import { KEEP_TALKS_DAYS } from '@typings/conversationApi';
import { InputField, OptionCards, SettingRow, SettingsGroup } from '@shared-components/ui';
import {
  DEPTH_LABELS, PATIENCE_COPY, PATIENCE_LABELS, TONE_LABELS, VERBOSITY_LABELS, toOptions,
} from '@app/lib/profile/options';
import { useDashboard } from '../../lib/context';

const NAME_MAX = 32;

// Each line restates what the voice worker is told for that choice.
const TONE_COPY: Record<AgentTone, string> = {
  formal: 'Professional and formal.',
  balanced: 'Friendly but professional.',
  casual: 'Casual and conversational.',
};
const VERBOSITY_COPY: Record<AgentVerbosity, string> = {
  concise: 'Two to three sentences, unless the visitor asks for more.',
  detailed: 'Fuller, more thorough answers when the visitor wants depth.',
};
const DEPTH_COPY: Record<AgentTechnicalDepth, string> = {
  high: 'Goes deep on technical details when asked.',
  medium: 'Balances technical and non-technical explanations.',
  low: 'Keeps explanations accessible and avoids jargon.',
};

type Interruptions = 'allowed' | 'blocked';
const INTERRUPTION_LABELS: Record<Interruptions, string> = { allowed: 'Allowed', blocked: 'Not allowed' };
const INTERRUPTION_COPY: Record<Interruptions, string> = {
  allowed: 'Visitors can talk over the agent, and it stops to listen.',
  blocked: 'The agent finishes each answer before it listens.',
};

type Keeping = 'kept' | 'not-kept';
const KEEPING_LABELS: Record<Keeping, string> = { kept: 'Keep them', 'not-kept': 'Don’t keep them' };
const KEEPING_COPY: Record<Keeping, string> = {
  kept: `You can read them for ${KEEP_TALKS_DAYS} days, as text. Visitors are told before they speak.`,
  'not-kept': 'Nothing is saved, and new questions don’t reach you.',
};

/** What the agent is called, how it words answers and when it takes its turn. */
export function BehaviourPanel() {
  const { profile, save } = useDashboard();
  const { agentPersona: persona, agentStack: { turnTaking } } = profile;
  const savePersona = (patch: Partial<AgentPersonaResponseDto>) => save({ agentPersona: patch });

  return (
    <div className="pv-behaviour">
      <SettingsGroup title="How it speaks" description="Changes apply from the next conversation, not one already in progress.">
        <SettingRow stacked label="Name" description="What the agent calls itself to visitors.">
          <AgentName saved={persona.agentName} onSave={(agentName) => savePersona({ agentName })} />
        </SettingRow>
        <ChoiceRow label="Tone" description="The manner of its answers." labels={TONE_LABELS} copy={TONE_COPY}
          value={persona.tone} onChange={(tone) => savePersona({ tone })} />
        <ChoiceRow label="Answer length" description="How much it says at once." labels={VERBOSITY_LABELS} copy={VERBOSITY_COPY}
          value={persona.verbosity} onChange={(verbosity) => savePersona({ verbosity })} />
        <ChoiceRow label="Technical depth" description="How much detail it goes into." labels={DEPTH_LABELS} copy={DEPTH_COPY}
          value={persona.technicalDepth} onChange={(technicalDepth) => savePersona({ technicalDepth })} />
      </SettingsGroup>

      <SettingsGroup title="How it takes turns">
        <ChoiceRow label="Interruptions" description="Whether a visitor can cut in while it speaks." labels={INTERRUPTION_LABELS} copy={INTERRUPTION_COPY}
          value={turnTaking.allowInterruptions ? 'allowed' : 'blocked'}
          onChange={(next) => save({ agentStack: { turnTaking: { allowInterruptions: next === 'allowed' } } })} />
        <ChoiceRow label="Patience" description="How long it waits when a visitor pauses." labels={PATIENCE_LABELS} copy={PATIENCE_COPY}
          value={turnTaking.patience} onChange={(patience) => save({ agentStack: { turnTaking: { patience } } })} />
      </SettingsGroup>

      <SettingsGroup title="What it keeps">
        <ChoiceRow label="Conversations" description="What people say to your agent. Sound is never kept." labels={KEEPING_LABELS} copy={KEEPING_COPY}
          value={persona.keepConversations ? 'kept' : 'not-kept'} onChange={(next) => savePersona({ keepConversations: next === 'kept' })} />
      </SettingsGroup>
    </div>
  );
}

/** A choice with what every option does in plain view. */
function ChoiceRow<T extends string>({ label, description, labels, copy, value, onChange }: {
  label: string;
  description: string;
  labels: Record<T, string>;
  copy: Record<T, string>;
  value: NoInfer<T>;
  onChange: (next: NoInfer<T>) => void;
}) {
  return (
    <SettingRow stacked label={label} description={description}>
      <OptionCards
        label={label}
        options={toOptions(labels).map((option) => ({ ...option, description: copy[option.value] }))}
        value={value}
        onChange={onChange}
      />
    </SettingRow>
  );
}

/**
 * The name is required, so a blank is never sent: the name from before this
 * edit is saved in its place (a half-erased one may already be queued).
 */
function AgentName({ saved, onSave }: { saved: string; onSave: (name: string) => void }) {
  // Held only while typing, so a save never trims a space out from under the cursor.
  const [edit, setEdit] = useState<{ before: string; text: string } | null>(null);
  const [restored, setRestored] = useState('');
  const blank = edit !== null && !edit.text.trim();

  const change = (text: string) => {
    const before = edit?.before ?? saved;
    const next = text.trim() || before;
    setEdit({ before, text });
    setRestored('');
    if (next && next !== saved) onSave(next);
  };

  const leave = () => {
    if (blank) setRestored(edit.before);
    setEdit(null);
  };

  return (
    <div className="pv-behaviour-name">
      <InputField
        label="Agent name"
        hideLabel
        required
        maxLength={NAME_MAX}
        autoComplete="off"
        value={edit?.text ?? saved}
        onChange={(event) => change(event.target.value)}
        onBlur={leave}
        hint={restored ? undefined : `Up to ${NAME_MAX} characters.`}
        error={blank ? `The agent needs a name. It stays “${edit.before}” until you type one.` : null}
      />
      <p className="pv-field-hint" role="status">
        {restored ? `The name can’t be empty, so we kept “${restored}”.` : null}
      </p>
    </div>
  );
}
