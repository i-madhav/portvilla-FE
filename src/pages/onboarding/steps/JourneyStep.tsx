import { useState, useMemo } from 'react';
import type { EntityType, TimelineEntryDto } from '@typings/profileApi';
import { EntityType as EntityTypeEnum } from '@typings/profileApi';
import { InputField, Notice, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptyTimelineEntry } from '@app/lib/profile/entryFactories';
import { timelineCategoriesFor } from '@app/lib/profile/options';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';

interface JourneyStepProps {
  entityType: EntityType;
  initial: TimelineEntryDto[];
  suggested: TimelineEntryDto[];
  onContinue: (timeline: TimelineEntryDto[]) => void;
  onSkip: () => void;
  onFinishNow: () => void;
  busy: boolean;
}

const isBlank = (t: TimelineEntryDto) =>
  !t.label.trim() && !t.date.trim() && !t.organization?.trim() && !t.description?.trim();
const isComplete = (t: TimelineEntryDto) => !!t.label.trim() && !!t.date.trim();

export function JourneyStep({ entityType, initial, suggested, onContinue, onSkip, onFinishNow, busy }: JourneyStepProps) {
  const [items, setItems] = useState<TimelineEntryDto[]>(() => (initial.length ? initial : suggested));
  const isIndividual = entityType === EntityTypeEnum.Individual;
  const categories = timelineCategoriesFor(entityType);

  // A row with content but no date/title used to be dropped on Continue without
  // a word — the user's typing simply disappeared. Now it blocks and says which
  // row needs what.
  const incomplete = useMemo(
    () => items.map((t, i) => ({ t, i })).filter(({ t }) => !isBlank(t) && !isComplete(t)),
    [items],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (incomplete.length > 0) return;
    onContinue(items.filter(isComplete));
  };

  return (
    <form className="pv-step-form" onSubmit={handleSubmit}>
      <StepHeader
        title={isIndividual ? 'Your journey' : 'Milestones'}
        subtitle={
          isIndividual
            ? 'Roles, education and milestones — the timeline your agent can walk a visitor through.'
            : 'Launches, funding, awards and other milestones — the timeline your agent can walk a visitor through.'
        }
      />

      {suggested.length > 0 && initial.length === 0 ? (
        <Notice>Drafted from your resume. Check the dates and titles — remove anything that isn’t right.</Notice>
      ) : null}

      <RepeatableList
        items={items}
        onChange={setItems}
        makeEmpty={() => emptyTimelineEntry(entityType)}
        addLabel="Add an entry"
        itemNoun="entry"
        emptyHint={
          isIndividual
            ? 'Nothing here yet. Add a role, a degree, or a moment that mattered.'
            : 'Nothing here yet. Add a launch, a raise, or a moment that mattered.'
        }
        renderItem={(item, update, index) => {
          const flawed = !isBlank(item) && !isComplete(item);
          return (
            <>
              <div className="pv-form-row">
                <SelectField id={`pv-tl-cat-${index}`} label="Type" options={categories} value={item.category} onChange={(category) => update({ category })} />
                <InputField id={`pv-tl-org-${index}`} label="Organization" optional value={item.organization ?? ''} onChange={(e) => update({ organization: e.target.value || null })} placeholder="Google" />
              </div>
              <InputField
                id={`pv-tl-label-${index}`}
                label="Title"
                value={item.label}
                onChange={(e) => update({ label: e.target.value })}
                placeholder="Senior Engineer"
                error={flawed && !item.label.trim() ? 'Add a title.' : null}
              />
              <div className="pv-form-row">
                <InputField
                  id={`pv-tl-start-${index}`}
                  label="Start"
                  type="month"
                  value={item.date}
                  onChange={(e) => update({ date: e.target.value })}
                  error={flawed && !item.date.trim() ? 'Add a start date.' : null}
                />
                <InputField id={`pv-tl-end-${index}`} label="End" type="month" optional hint="Leave blank if current" value={item.endDate ?? ''} onChange={(e) => update({ endDate: e.target.value || null })} />
              </div>
              <TextareaField id={`pv-tl-desc-${index}`} label="Description" optional rows={2} value={item.description ?? ''} onChange={(e) => update({ description: e.target.value || null })} placeholder="What you did or achieved…" />
            </>
          );
        }}
      />

      {incomplete.length > 0 ? (
        <Notice tone="error">
          {incomplete.length === 1
            ? `Entry ${incomplete[0].i + 1} needs a title and a start date.`
            : `${incomplete.length} entries need a title and a start date.`}{' '}
          Fill them in or remove them — we won’t drop them quietly.
        </Notice>
      ) : null}

      <StepActions continueLabel="Continue" onSkip={onSkip} onFinishNow={onFinishNow} busy={busy} disabled={incomplete.length > 0} />
    </form>
  );
}
