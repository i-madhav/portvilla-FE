import { useState } from 'react';
import { Button, InputField, SelectField, TextareaField } from '@shared-components/ui';
import { EntityType as EntityTypeEnum } from '@typings/profileApi';
import { ENTITY_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';
import type { IdentityStepData } from '../lib/onboardingData';

interface IdentityStepProps {
  initial: IdentityStepData;
  onContinue: (data: IdentityStepData) => void;
  /** Back to the Describe path, carrying what was typed here. */
  onDescribeInstead: (data: IdentityStepData) => void;
  busy: boolean;
}

const ENTITY_OPTIONS = toOptions(ENTITY_TYPE_LABELS);

export function IdentityStep({ initial, onContinue, onDescribeInstead, busy }: IdentityStepProps) {
  const [data, setData] = useState<IdentityStepData>(initial);
  // Seven fields at once read as a wall. Only `name` is actually required, so
  // the rest of the long tail stays folded until asked for.
  const [expanded, setExpanded] = useState(
    () => !!(initial.about || initial.location || initial.foundedOrBorn || initial.industry || initial.availability),
  );

  const set = <K extends keyof IdentityStepData>(key: K) => (value: IdentityStepData[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const canContinue = data.name.trim().length > 0 && !busy;
  const isIndividual = data.entityType === EntityTypeEnum.Individual;

  return (
    <form
      className="pv-step-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canContinue) return;
        onContinue(data);
      }}
    >
      <StepHeader
        title="Give your agent the essentials"
        subtitle="Start with the facts it needs to introduce and represent you accurately. You can add depth later."
      />

      <SelectField id="pv-entity" label="This profile is for" options={ENTITY_OPTIONS} value={data.entityType} onChange={set('entityType')} />

      <InputField
        id="pv-name"
        label={isIndividual ? 'Your name' : 'Name'}
        required
        value={data.name}
        onChange={(e) => set('name')(e.target.value)}
        placeholder={isIndividual ? 'Jane Doe' : 'Acme Corp'}
        autoFocus
      />

      <InputField
        id="pv-tagline"
        label="Tagline"
        optional
        hint="One line your agent can use to explain what you do."
        value={data.tagline}
        onChange={(e) => set('tagline')(e.target.value)}
        placeholder="Full-stack engineer building developer tools"
        maxLength={120}
      />

      <TextareaField
        id="pv-bio"
        label="Short bio"
        optional
        hint="Your agent uses this to introduce you. A couple of sentences is plenty."
        value={data.bio}
        onChange={(e) => set('bio')(e.target.value)}
        placeholder="I design and build systems that…"
        rows={3}
        maxLength={500}
      />

      <div>
        <Button variant="tertiary" icon={expanded ? 'chevron-up' : 'chevron-down'} onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
          {expanded ? 'Fewer details' : 'Add location, industry, availability'}
        </Button>
      </div>

      {expanded ? (
        <>
          <TextareaField id="pv-about" label="About" optional hint="The longer story, if you want one." value={data.about} onChange={(e) => set('about')(e.target.value)} placeholder="Background, what drives you, what you're building…" rows={4} maxLength={2000} />
          <div className="pv-form-row">
            <InputField id="pv-location" label="Location" optional value={data.location} onChange={(e) => set('location')(e.target.value)} placeholder="Berlin, DE" />
            <InputField id="pv-industry" label="Industry" optional value={data.industry} onChange={(e) => set('industry')(e.target.value)} placeholder="Fintech" />
            <InputField id="pv-founded" label={isIndividual ? 'Born' : 'Founded'} optional value={data.foundedOrBorn} onChange={(e) => set('foundedOrBorn')(e.target.value)} placeholder="2019" />
          </div>
          <InputField id="pv-availability" label="Availability" optional hint="Shown as a badge on your profile." value={data.availability} onChange={(e) => set('availability')(e.target.value)} placeholder="Open to freelance" />
        </>
      ) : null}

      <StepActions continueLabel="Save core context" disabled={!canContinue} busy={busy} disabledHint="Add your name to continue." />

      {/* The point where this stops being a draft and starts saving to the
          agent's knowledge record. Visibility may still be private. */}
      <p className="pv-small pv-step-note">Your agent’s knowledge record starts here. Every later step saves as you go.</p>

      <Button variant="tertiary" className="pv-step-switch" onClick={() => onDescribeInstead(data)} disabled={busy}>
        Describe it in one go instead
      </Button>
    </form>
  );
}
