import { useState } from 'react';
import { Button, InputField, SelectField } from '@shared-components/ui';
import { DescriptionField } from '@shared-components/forms/DescriptionField';
import { isDescriptionReady } from '@app/lib/profile/draft';
import { DESCRIBE_GUIDANCE, ENTITY_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { MIN_DESCRIPTION_LENGTH, type EntityType } from '@typings/profileApi';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';
import type { IdentityStepData } from '../lib/onboardingData';

const ENTITY_OPTIONS = toOptions(ENTITY_TYPE_LABELS);

const NAME_LABELS: Record<EntityType, string> = {
  individual: 'Your name',
  company: 'Company name',
  product: 'Product name',
  organization: 'Organization name',
};

const NAME_ID = 'pv-describe-name';
const DESCRIPTION_ID = 'pv-describe-text';

const focusField = (id: string) => document.getElementById(id)?.focus();

/** Who the agent is for, their name, and one description the whole profile is drafted from. */
export function DescribeStep({ flow }: StepProps) {
  const { data, patch } = flow;
  const { identity, description } = data;
  const setIdentity = (part: Partial<IdentityStepData>) => patch({ identity: { ...identity, ...part } });

  const trimmed = description.trim();
  const hasName = identity.name.trim().length > 0;
  const ready = isDescriptionReady(description);
  const drafted = data.generated !== null && data.generatedFrom === trimmed;

  // A touch keyboard opening unasked would cover half the page.
  const [focusOnOpen] = useState(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return null;
    return hasName ? DESCRIPTION_ID : NAME_ID;
  });

  const submit = () => {
    if (!hasName) focusField(NAME_ID);
    else if (!ready) focusField(DESCRIPTION_ID);
    void flow.next();
  };

  return (
    <StepForm flow={flow} onSubmit={submit}>
      <StepHeader
        title="Who should your agent speak for?"
        subtitle="Write a few sentences. AI drafts your whole profile from them, and you check it first."
      />

      <div className="pv-form-row">
        <SelectField
          id="pv-describe-type"
          label="This is for"
          options={ENTITY_OPTIONS}
          value={identity.entityType}
          onChange={(entityType) => setIdentity({ entityType })}
        />
        <InputField
          id={NAME_ID}
          label={NAME_LABELS[identity.entityType]}
          value={identity.name}
          onChange={(event) => setIdentity({ name: event.target.value })}
          error={flow.problem && !hasName ? 'Add a name.' : null}
          autoComplete={identity.entityType === 'individual' ? 'name' : 'organization'}
          autoFocus={focusOnOpen === NAME_ID}
          aria-required
        />
      </div>

      <DescriptionField
        id={DESCRIPTION_ID}
        value={description}
        onChange={(next) => patch({ description: next })}
        autoFocus={focusOnOpen === DESCRIPTION_ID}
        error={flow.problem && !ready
          ? `Write a little more: about ${MIN_DESCRIPTION_LENGTH - trimmed.length} more characters.`
          : null}
      />

      <section className="pv-describe-guide" aria-labelledby="pv-describe-guide-title">
        <h2 className="pv-label" id="pv-describe-guide-title">Worth mentioning</h2>
        <ul className="pv-small">
          {DESCRIBE_GUIDANCE[identity.entityType].map((line) => <li key={line}>{line}</li>)}
        </ul>
      </section>

      <p className="pv-small">
        {drafted
          ? 'Your description hasn’t changed, so your draft is waiting. Nothing in it is published until you accept it.'
          : 'Drafting usually takes under a minute. Nothing in the draft is published until you accept it.'}
        {' '}Your description goes to an AI model and visitors never see it.
      </p>

      <StepActions flow={flow} label={drafted ? 'Back to your draft' : 'Draft my profile with AI'} actionIcon={drafted ? undefined : 'spark'} />

      <div className="pv-describe-manual">
        <Button variant="tertiary" size="lg" onClick={() => flow.switchPath('manual')} disabled={flow.busy}>
          Fill it in step by step instead
        </Button>
        <p className="pv-small">What you’ve typed is kept.</p>
      </div>
    </StepForm>
  );
}
