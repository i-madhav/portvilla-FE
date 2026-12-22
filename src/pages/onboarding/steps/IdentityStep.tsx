import { useState } from 'react';
import { Button, Icon, InputField, SelectField, TextareaField } from '@shared-components/ui';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { IDENTITY_WORDING, limitNote } from '@app/lib/profile/identityWording';
import { ENTITY_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';
import type { IdentityStepData } from '../lib/onboardingData';


const ENTITY_OPTIONS = toOptions(ENTITY_TYPE_LABELS);
const NAME_ID = 'pv-name';

const withLimit = (hint: string, value: string, max: number): string =>
  [hint, limitNote(value, max)].filter(Boolean).join(' ');

/** Who the agent speaks for. Only the name is required; creates the profile on this path. */
export function IdentityStep({ flow }: StepProps) {
  const { data, patch } = flow;
  const { identity } = data;
  const wording = IDENTITY_WORDING[identity.entityType];
  const set = <K extends keyof IdentityStepData>(key: K, value: IdentityStepData[K]) =>
    patch({ identity: { ...identity, [key]: value } });

  const extras = [identity.about, identity.location, identity.foundedOrBorn, identity.industry, identity.availability];
  const [open, setOpen] = useState(() => extras.some(Boolean));
  const unnamed = !identity.name.trim();

  const submit = () => {
    if (unnamed) document.getElementById(NAME_ID)?.focus();
    void flow.next();
  };

  return (
    <StepForm flow={flow} onSubmit={submit}>
      <StepHeader
        title="The essentials"
        subtitle="Only the name is needed. You can add or change the rest later."
      />

      <SelectField
        id="pv-entity"
        label="This profile is for"
        hint={`Your agent talks about ${identity.entityType === 'individual' ? 'a person' : `${entityCopy(identity.entityType).article} ${entityCopy(identity.entityType).noun}`}.`}
        options={ENTITY_OPTIONS}
        value={identity.entityType}
        onChange={(entityType) => set('entityType', entityType)}
      />

      <InputField
        id={NAME_ID}
        label={wording.name}
        required
        hint="Your agent uses this name."
        error={flow.problem && unnamed ? 'Add a name.' : null}
        value={identity.name}
        onChange={(event) => set('name', event.target.value)}
        placeholder={wording.nameExample}
        autoFocus={unnamed}
      />

      <InputField
        id="pv-tagline"
        label="Tagline"
        optional
        hint={withLimit('One line. Your agent introduces you with it.', identity.tagline, 120)}
        maxLength={120}
        value={identity.tagline}
        onChange={(event) => set('tagline', event.target.value)}
        placeholder={wording.taglineExample}
      />

      <TextareaField
        id="pv-bio"
        label="Short bio"
        optional
        hint={withLimit('A couple of sentences for your page. Your agent draws on it while About is empty.', identity.bio, 500)}
        maxLength={500}
        rows={3}
        value={identity.bio}
        onChange={(event) => set('bio', event.target.value)}
        placeholder={wording.bioExample}
      />

      <details className="pv-more" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className="pv-more-summary pv-focusable">
          <span className="pv-more-title">More details, optional</span>
          <span className="pv-small">About, location, {wording.since.toLowerCase()}, industry, availability</span>
          <Icon name="chevron-down" />
        </summary>
        <div className="pv-step-form pv-more-body">
          <TextareaField
            id="pv-about"
            label="About"
            optional
            hint={withLimit('The longer story. Your agent knows it from the start of a call.', identity.about, 2000)}
            maxLength={2000}
            rows={4}
            value={identity.about}
            onChange={(event) => set('about', event.target.value)}
            placeholder={wording.aboutExample}
          />
          <div className="pv-form-row">
            <InputField id="pv-location" label="Location" optional hint="Shown on your page." value={identity.location} onChange={(event) => set('location', event.target.value)} placeholder="Berlin, DE" />
            <InputField id="pv-founded" label={wording.since} optional hint="Shown on your intro slide." value={identity.foundedOrBorn} onChange={(event) => set('foundedOrBorn', event.target.value)} placeholder="2019" />
          </div>
          <InputField id="pv-industry" label="Industry" optional hint="Shown on your page." value={identity.industry} onChange={(event) => set('industry', event.target.value)} placeholder="Fintech" />
          <InputField id="pv-availability" label="Availability" optional hint="Highlighted on your page." value={identity.availability} onChange={(event) => set('availability', event.target.value)} placeholder={wording.availabilityExample} />
        </div>
      </details>

      <StepActions flow={flow} allowFinish={flow.profileCreated} />

      <Button variant="tertiary" size="lg" className="pv-step-switch" onClick={() => flow.switchPath('generated')} disabled={flow.busy}>
        Let AI draft it from a description
      </Button>
      <p className="pv-small pv-step-note">What you’ve typed here is kept.</p>
    </StepForm>
  );
}
