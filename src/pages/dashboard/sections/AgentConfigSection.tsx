import { useState } from 'react';
import type {
  AgentPersonaResponseDto,
  AgentTechnicalDepth,
  AgentTone,
  AgentVerbosity,
} from '@typings/profileApi';
import { InputField, SelectField } from '@shared-components/ui';
import { DEPTH_LABELS, TONE_LABELS, VERBOSITY_LABELS, toOptions } from '@app/lib/profile/options';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { KeyValue, KeyValueList } from '../components/KeyValue';
import { useSectionForm } from '../hooks/useSectionForm';
import type { SectionProps } from './types';

const TONE_OPTIONS = toOptions(TONE_LABELS);
const VERBOSITY_OPTIONS = toOptions(VERBOSITY_LABELS);
const DEPTH_OPTIONS = toOptions(DEPTH_LABELS);

/**
 * How the agent speaks — the words. What it runs on (voice, models, language,
 * turn-taking) is `agent-stack/AgentStackSection`.
 */
export function AgentConfigSection({ profile, save }: SectionProps) {
  const persona = profile.agentPersona;
  return (
    <EditableSection
      title="Conversation style"
      description="The name, tone and depth visitors experience when they talk to your representative."
      view={
        <KeyValueList>
          <KeyValue label="Agent name" value={persona.agentName} />
          <KeyValue label="Tone" value={TONE_LABELS[persona.tone]} />
          <KeyValue label="Answers" value={VERBOSITY_LABELS[persona.verbosity]} />
          <KeyValue label="Technical depth" value={DEPTH_LABELS[persona.technicalDepth]} />
        </KeyValueList>
      }
      edit={({ done }) => <VoicePersonaEdit persona={persona} save={save} done={done} />}
    />
  );
}

function VoicePersonaEdit({ persona, save, done }: { persona: AgentPersonaResponseDto; save: SectionProps['save']; done: () => void }) {
  const [agentName, setAgentName] = useState(persona.agentName);
  const [tone, setTone] = useState<AgentTone>(persona.tone);
  const [verbosity, setVerbosity] = useState<AgentVerbosity>(persona.verbosity);
  const [technicalDepth, setTechnicalDepth] = useState<AgentTechnicalDepth>(persona.technicalDepth);
  const form = useSectionForm(save, done);
  const nameMissing = !agentName.trim();

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => nameMissing ? null : ({
        agentPersona: { agentName: agentName.trim(), tone, verbosity, technicalDepth },
      }))}
    >
      <InputField label="Agent name" required maxLength={32} value={agentName} onChange={(event) => setAgentName(event.target.value)} error={nameMissing ? 'Your agent needs a name to introduce itself.' : null} />
      <div className="pv-form-row">
        <SelectField label="Tone" options={TONE_OPTIONS} value={tone} onChange={setTone} />
        <SelectField label="Answers" options={VERBOSITY_OPTIONS} value={verbosity} onChange={setVerbosity} />
        <SelectField label="Technical depth" options={DEPTH_OPTIONS} value={technicalDepth} onChange={setTechnicalDepth} />
      </div>
      <EditActions onCancel={done} saving={form.saving} disabled={nameMissing} />
    </form>
  );
}
