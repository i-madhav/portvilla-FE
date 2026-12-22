import { Notice } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { TimelineFields } from '@shared-components/profile-fields/TimelineFields';
import { emptyTimelineEntry } from '@app/lib/profile/entryFactories';
import { timelineProblems } from '@app/lib/profile/validation';
import { formatMonth } from '@app/lib/format';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';

/** Roles, study and milestones: the dated story the agent can walk a visitor through. */
export function JourneyStep({ flow }: StepProps) {
  const { data, patch } = flow;
  const { entityType } = data.identity;
  const individual = entityType === 'individual';
  const found = data.fromResume?.timeline ?? 0;

  return (
    <StepForm flow={flow}>
      <StepHeader
        title={individual ? 'Your experience' : 'Milestones'}
        subtitle={individual
          ? 'Roles, study and career highlights. Two or three recent ones are plenty to start.'
          : 'Launches, funding, awards. Two or three recent ones are plenty to start.'}
      />

      {found > 0 ? <Notice>{found} {found === 1 ? 'entry' : 'entries'} from your résumé. Open each one to check it, and remove what isn’t right.</Notice> : null}

      <RepeatableList
        items={data.timeline}
        onChange={(timeline) => patch({ timeline })}
        makeEmpty={() => emptyTimelineEntry(entityType)}
        addLabel={individual ? 'Add experience' : 'Add a milestone'}
        itemNoun="entry"
        emptyHint="Nothing here yet. Your agent can only talk about dates and places you add."
        summary={(entry) => ({ title: entry.label, meta: [entry.organization, entry.date && formatMonth(entry.date)].filter(Boolean).join(' · ') })}
        showProblems={flow.problem !== null}
        problemOf={(entry) => Object.values(timelineProblems(entry))[0] ?? null}
        renderItem={(entry, update) => (
          <TimelineFields value={entry} update={update} problems={flow.problem ? timelineProblems(entry) : {}} entityType={entityType} />
        )}
      />

      <StepActions flow={flow} allowFinish />
    </StepForm>
  );
}
