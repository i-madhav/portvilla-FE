import { useState } from 'react';
import type { TurnPatience } from '@typings/profileApi';
import { CheckboxField, Segmented } from '@shared-components/ui';
import { PATIENCE_COPY, PATIENCE_LABELS, toOptions } from '@app/lib/profile/options';
import { EditableSection } from '../../components/EditableSection';
import { EditActions } from '../../components/EditActions';
import { KeyValue, KeyValueList } from '../../components/KeyValue';
import { useSectionForm } from '../../hooks/useSectionForm';
import type { StackCardProps, StackEditProps } from './types';

const PATIENCE_OPTIONS = toOptions(PATIENCE_LABELS);

/** When the agent takes its turn, and whether the visitor may take it back. */
export function FlowCard(props: StackCardProps) {
  const { stack } = props;
  return (
    <EditableSection
      title="Conversation flow"
      description="How quickly the agent answers, and whether a visitor can talk over it."
      view={
        <KeyValueList>
          <KeyValue label="Interruptions" value={stack.turnTaking.allowInterruptions ? 'Visitors can interrupt' : 'The agent finishes its sentence'} />
          <KeyValue label="Patience" value={PATIENCE_LABELS[stack.turnTaking.patience]} />
        </KeyValueList>
      }
      edit={({ done }) => <FlowEdit {...props} done={done} />}
    />
  );
}

function FlowEdit({ stack, save, done }: StackEditProps) {
  const [allowInterruptions, setAllow] = useState(stack.turnTaking.allowInterruptions);
  const [patience, setPatience] = useState<TurnPatience>(stack.turnTaking.patience);
  const form = useSectionForm(save, done);

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => ({ agentStack: { turnTaking: { allowInterruptions, patience } } }))}
    >
      <CheckboxField
        label="Let visitors interrupt while the agent is speaking"
        checked={allowInterruptions}
        onChange={(event) => setAllow(event.target.checked)}
      />
      <div className="pv-field-chrome">
        <Segmented label="Patience" options={PATIENCE_OPTIONS} value={patience} onChange={setPatience} />
        <p className="pv-field-hint">{PATIENCE_COPY[patience]}</p>
      </div>
      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}
