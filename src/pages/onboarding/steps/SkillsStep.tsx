import { useState, useCallback } from 'react';
import type { CapabilityEntryDto } from '@typings/profileApi';
import { Notice } from '@shared-components/ui';
import { ChipInput } from '@shared-components/forms/ChipInput';
import { emptyCapability } from '@app/lib/profile/entryFactories';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';

interface SkillsStepProps {
  initial: CapabilityEntryDto[];
  /** Skill names drafted from the resume, offered as one-tap adds. */
  suggested: string[];
  onContinue: (capabilities: CapabilityEntryDto[]) => void;
  onSkip: () => void;
  onFinishNow: () => void;
  busy: boolean;
}

/**
 * Onboarding captures the name only. Category, proficiency and years are
 * refinements the dashboard handles — asking for them here is what turned eight
 * skills into twenty-four fields and made this the most abandoned step.
 */
export function SkillsStep({ initial, suggested, onContinue, onSkip, onFinishNow, busy }: SkillsStepProps) {
  const [names, setNames] = useState<string[]>(() => initial.map((c) => c.name));

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const cleaned = names.map((n) => n.trim()).filter(Boolean);
      // Preserve any detail already attached to a skill (e.g. from a previous
      // pass through the flow) rather than flattening it back to a bare name.
      const byName = new Map(initial.map((c) => [c.name.toLowerCase(), c]));
      onContinue(cleaned.map((n) => byName.get(n.toLowerCase()) ?? emptyCapability(n)));
    },
    [names, initial, onContinue],
  );

  return (
    <form className="pv-step-form" onSubmit={handleSubmit}>
      <StepHeader
        title="What are you good at?"
        subtitle="Type a skill and press Enter. These are what your agent will speak to."
      />

      {suggested.length > 0 ? (
        <Notice>We drafted these from your resume — tap to add the ones that fit, ignore the rest.</Notice>
      ) : null}

      <div className="pv-field-chrome">
        <ChipInput
          ariaLabel="Skills"
          values={names}
          onChange={setNames}
          placeholder="React, System design, Brand strategy…"
          suggestions={suggested}
        />
        <p className="pv-field-hint">
          {names.length === 0
            ? 'Most profiles list five to ten.'
            : `${names.length} skill${names.length === 1 ? '' : 's'} · add proficiency and grouping later from your dashboard`}
        </p>
      </div>

      <StepActions continueLabel="Continue" onSkip={onSkip} onFinishNow={onFinishNow} busy={busy} />
    </form>
  );
}
