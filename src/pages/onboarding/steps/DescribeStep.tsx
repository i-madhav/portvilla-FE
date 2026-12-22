import { useState } from 'react';
import { Button, InputField, SelectField } from '@shared-components/ui';
import { DescriptionField } from '@shared-components/forms/DescriptionField';
import type { EntityType } from '@typings/profileApi';
import { DESCRIBE_GUIDANCE, ENTITY_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { isDescriptionReady } from '@app/lib/profile/draft';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';

export interface DescribeValues {
  entityType: EntityType;
  name: string;
  description: string;
}

interface DescribeStepProps {
  initial: DescribeValues;
  busy: boolean;
  onContinue: (values: DescribeValues) => void;
  /** The manual steps instead — with whatever was typed here carried over. */
  onManual: (values: DescribeValues) => void;
}

const ENTITY_OPTIONS = toOptions(ENTITY_TYPE_LABELS);

/**
 * The create step of the generated path (plan §10): what the profile is for,
 * its name, and one description. The profile is created here with the
 * description saved as its brief; every section is then drafted from it.
 */
export function DescribeStep({ initial, busy, onContinue, onManual }: DescribeStepProps) {
  const [values, setValues] = useState<DescribeValues>(initial);
  const set = <K extends keyof DescribeValues>(key: K) => (value: DescribeValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const hasName = values.name.trim().length > 0;
  const ready = isDescriptionReady(values.description);
  const isIndividual = values.entityType === 'individual';

  return (
    <form
      className="pv-step-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (hasName && ready && !busy) onContinue(values);
      }}
    >
      <StepHeader
        title="Describe it in your own words"
        subtitle="One description is all your agent needs. Portvilla drafts every section of your deck from it, and you review everything before it is saved."
      />

      <div className="pv-form-row">
        <SelectField id="pv-entity" label="This profile is for" options={ENTITY_OPTIONS} value={values.entityType} onChange={set('entityType')} />
        <InputField
          id="pv-name"
          label={isIndividual ? 'Your name' : 'Name'}
          required
          value={values.name}
          onChange={(e) => set('name')(e.target.value)}
          placeholder={isIndividual ? 'Jane Doe' : 'Acme'}
          autoFocus
        />
      </div>

      <aside className="pv-describe-guide" aria-labelledby="pv-describe-guide-title">
        <p className="pv-eyebrow" id="pv-describe-guide-title">What to include</p>
        <ul>
          {DESCRIBE_GUIDANCE[values.entityType].map((line) => (
            <li key={line} className="pv-small">{line}</li>
          ))}
        </ul>
        <p className="pv-small">Only what you write here is used — nothing is invented, and anything unclear is left out.</p>
      </aside>

      <DescriptionField id="pv-description" value={values.description} onChange={set('description')} />

      <p className="pv-small">
        <span className="pv-eyebrow" data-tone="accent">Privacy</span>{' '}
        Your description is kept privately on your profile and sent to an AI model to draft the sections. Visitors never see it.
      </p>

      <StepActions
        continueLabel="Draft my deck"
        disabled={!hasName || !ready}
        busy={busy}
        disabledHint={!hasName ? 'Add a name to continue.' : 'Write a little more to continue — about three sentences at least.'}
      />

      <Button variant="tertiary" className="pv-step-switch" onClick={() => onManual(values)} disabled={busy}>
        I’d rather fill it in step by step
      </Button>
    </form>
  );
}
