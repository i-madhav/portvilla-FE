import { useMemo, useState } from 'react';
import { Field, SelectField } from '@shared-components/ui';
import { ChipInput } from '@shared-components/forms/ChipInput';
import { EditableSection } from '../../components/EditableSection';
import { EditActions } from '../../components/EditActions';
import { KeyValue, KeyValueList } from '../../components/KeyValue';
import { useSectionForm } from '../../hooks/useSectionForm';
import { llmLabel, sttFor, sttLabel } from '../../lib/agentStack';
import type { StackCardProps, StackEditProps } from './types';

const MAX_KEYTERMS = 40;

/**
 * The two models under the conversation, and the words they must get right.
 * The pipeline kinds that are not available yet are listed with the reason, so
 * the owner can tell a roadmap item from a missing feature.
 */
export function ModelsCard(props: StackCardProps) {
  const { stack, catalog } = props;
  const pipeline = catalog.pipelines.find((p) => p.id === stack.pipeline);
  const unavailable = catalog.pipelines.filter((p) => !p.available);
  return (
    <EditableSection
      title="Models"
      description="What listens, what thinks, and the words the agent must recognise reliably."
      view={
        <div className="pv-stack-tight">
          <KeyValueList>
            <KeyValue label="Listening" value={sttLabel(catalog, stack.stt.model)} />
            <KeyValue label="Thinking" value={llmLabel(catalog, stack.llm.model)} />
            <KeyValue label="Extra terms" value={stack.stt.keyterms.length ? stack.stt.keyterms.join(', ') : null} />
            <KeyValue label="Pipeline" value={pipeline?.label ?? stack.pipeline} />
          </KeyValueList>
          <ul className="pv-small pv-unavailable">
            {unavailable.map((p) => (
              <li key={p.id}><strong>{p.label}</strong> — not yet. {p.reason}</li>
            ))}
            <li><strong>Video avatar</strong> — not yet. {catalog.avatar.reason}</li>
          </ul>
        </div>
      }
      edit={({ done }) => <ModelsEdit {...props} done={done} />}
    />
  );
}

function ModelsEdit({ stack, catalog, save, done }: StackEditProps) {
  const [stt, setStt] = useState(stack.stt.model);
  const [llm, setLlm] = useState(stack.llm.model);
  const [keyterms, setKeyterms] = useState<string[]>(stack.stt.keyterms);
  const form = useSectionForm(save, done);

  const sttModels = useMemo(
    () => sttFor(catalog, stack.language.primary, stack.language.listen),
    [catalog, stack.language.primary, stack.language.listen],
  );
  const sttOptions = sttModels.map((m) => ({ value: m.id, label: m.label }));
  const llmOptions = catalog.llm.map((m) => ({ value: m.id, label: m.label }));
  const sttChosen = catalog.stt.find((m) => m.id === stt);
  const llmChosen = catalog.llm.find((m) => m.id === llm);

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => ({ agentStack: { stt: { model: stt, keyterms }, llm: { model: llm } } }))}
    >
      <SelectField
        label="Listening model"
        options={sttOptions}
        value={stt}
        onChange={setStt}
        hint={sttChosen?.description ?? 'Only models that understand your primary language are listed.'}
      />
      <SelectField label="Thinking model" options={llmOptions} value={llm} onChange={setLlm} hint={llmChosen?.description} />
      <Field
        label="Extra terms to recognise"
        optional
        hint={
          sttChosen?.keyterms === false
            ? `${sttChosen.label} does not take a term list; the terms are kept for when you switch back.`
            : 'Your name, your agent’s name and your work titles are already covered. Add product names, acronyms or jargon visitors will say.'
        }
      >
        {() => (
          <ChipInput
            values={keyterms}
            onChange={(next) => setKeyterms(next.slice(0, MAX_KEYTERMS))}
            placeholder="e.g. Kubernetes, FinOps"
            maxLength={50}
            ariaLabel="Extra terms to recognise"
          />
        )}
      </Field>
      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}
