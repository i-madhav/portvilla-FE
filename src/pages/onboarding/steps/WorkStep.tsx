import { useState, useMemo } from 'react';
import type { EntityType, WorkEntryDto } from '@typings/profileApi';
import { Field, InputField, Notice, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { ChipInput } from '@shared-components/forms/ChipInput';
import { emptyWork } from '@app/lib/profile/entryFactories';
import { workTypesFor } from '@app/lib/profile/options';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';

/** A resume-drafted work: everything a saved one has, but the date may be unknown yet. */
type WorkDraft = Omit<WorkEntryDto, 'date'> & { date: string | null };

interface WorkStepProps {
  entityType: EntityType;
  initial: WorkEntryDto[];
  suggested: WorkDraft[];
  onContinue: (works: WorkEntryDto[]) => void;
  onSkip: () => void;
  onFinishNow: () => void;
  busy: boolean;
}

const isBlank = (w: WorkDraft) =>
  !w.name.trim() && !w.description.trim() && !w.tagline?.trim() && w.technologies.length === 0;
// A date is required to save, but not to count as "started" — that distinction
// is what lets `incomplete` name the actual missing field instead of just "invalid".
const hasName = (w: WorkDraft) => !!w.name.trim();
const isComplete = (w: WorkDraft) => hasName(w) && !!w.date?.trim();

export function WorkStep({ entityType, initial, suggested, onContinue, onSkip, onFinishNow, busy }: WorkStepProps) {
  const [items, setItems] = useState<WorkDraft[]>(() => (initial.length ? initial : suggested));
  const types = workTypesFor(entityType);

  const incomplete = useMemo(
    () => items.map((w, i) => ({ w, i })).filter(({ w }) => !isBlank(w) && !isComplete(w)),
    [items],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (incomplete.length > 0) return;
    // `isComplete` already proved `date` is non-empty for every item kept here.
    onContinue(items.filter(isComplete) as WorkEntryDto[]);
  };

  return (
    <form className="pv-step-form" onSubmit={handleSubmit}>
      <StepHeader
        title="What have you built?"
        subtitle="Projects, products, writing — the things you’d want someone to ask about."
      />

      {suggested.length > 0 && initial.length === 0 ? (
        <Notice>Drafted from your resume. Edit the descriptions so they sound like you.</Notice>
      ) : null}

      <RepeatableList
        items={items}
        onChange={setItems}
        makeEmpty={() => emptyWork(entityType)}
        addLabel="Add a project"
        itemNoun="project"
        emptyHint="Nothing here yet. Even one strong project gives your agent a lot to work with."
        renderItem={(item, update, index) => {
          const started = !isBlank(item);
          return (
            <>
              <div className="pv-form-row">
                <SelectField id={`pv-w-type-${index}`} label="Type" options={types} value={item.type} onChange={(type) => update({ type })} />
                <InputField
                  id={`pv-w-name-${index}`}
                  label="Name"
                  value={item.name}
                  onChange={(e) => update({ name: e.target.value })}
                  placeholder="Portvilla"
                  error={started && !hasName(item) ? 'Add a name.' : null}
                />
              </div>
              <InputField id={`pv-w-tagline-${index}`} label="One-liner" optional value={item.tagline ?? ''} onChange={(e) => update({ tagline: e.target.value || null })} placeholder="An AI agent for your portfolio" maxLength={120} />
              <TextareaField id={`pv-w-desc-${index}`} label="Description" rows={3} value={item.description} onChange={(e) => update({ description: e.target.value })} placeholder="What it does, and what you did on it…" />
              <Field label="Built with" optional>
                {() => (
                  <ChipInput ariaLabel={`Technologies for project ${index + 1}`} values={item.technologies} onChange={(technologies) => update({ technologies })} placeholder="TypeScript, Postgres…" />
                )}
              </Field>
              <div className="pv-form-row">
                <InputField id={`pv-w-url-${index}`} label="Link" optional type="url" value={item.url ?? ''} onChange={(e) => update({ url: e.target.value || null })} placeholder="https://…" />
                <InputField id={`pv-w-repo-${index}`} label="Repo" optional type="url" value={item.repoUrl ?? ''} onChange={(e) => update({ repoUrl: e.target.value || null })} placeholder="https://github.com/…" />
              </div>
              <InputField
                id={`pv-w-date-${index}`}
                label="Date"
                type="month"
                value={item.date ?? ''}
                onChange={(e) => update({ date: e.target.value })}
                error={started && !item.date?.trim() ? 'When did this happen? Needed to place it on the timeline.' : null}
              />
            </>
          );
        }}
      />

      {incomplete.length > 0 ? (
        <Notice tone="error">
          {incomplete.length === 1
            ? `Project ${incomplete[0].i + 1} needs ${!hasName(incomplete[0].w) ? 'a name' : 'a date'}.`
            : `${incomplete.length} projects need a name and a date.`}{' '}
          Fill it in or remove the entry.
        </Notice>
      ) : null}

      <StepActions continueLabel="Continue" onSkip={onSkip} onFinishNow={onFinishNow} busy={busy} disabled={incomplete.length > 0} />
    </form>
  );
}
