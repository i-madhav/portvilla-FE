import type { TimelineEntryDto } from '@typings/profileApi';
import { TimelineFields } from '@shared-components/profile-fields/TimelineFields';
import { emptyTimelineEntry } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { TIMELINE_CATEGORY_LABELS } from '@app/lib/profile/options';
import { timelineProblems } from '@app/lib/profile/validation';
import { formatMonth } from '@app/lib/format';
import { CollectionEditor } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';

/** Only these can still be going on; an award or a launch is one moment. */
const LASTING: ReadonlySet<TimelineEntryDto['category']> = new Set(['career', 'education']);

function when(entry: TimelineEntryDto): string {
  const start = formatMonth(entry.date);
  if (entry.endDate) return `${start} – ${formatMonth(entry.endDate)}`;
  return LASTING.has(entry.category) ? `${start} – now` : start;
}

function TimelineEntry({ entry }: { entry: TimelineEntryDto }) {
  return (
    <>
      <span className="pv-entry-when">{when(entry)}</span>
      <span className="pv-entry-main">
        <span className="pv-entry-name">{entry.label}</span>
        <span className="pv-entry-meta">{[entry.organization, TIMELINE_CATEGORY_LABELS[entry.category]].filter(Boolean).join(' · ')}</span>
        {entry.description ? <span className="pv-entry-text">{entry.description}</span> : null}
      </span>
    </>
  );
}

/** Experience, milestones or releases: the dated story, newest wherever the owner puts it. */
export function TimelineSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const entityType = profile.identity.entityType;
  const individual = entityType === 'individual';

  return (
    <CollectionEditor
      title={entityCopy(entityType).timeline}
      description={individual ? 'Roles, study, certifications and career highlights.' : 'Dated launches, awards and moments that shaped the story.'}
      noun="entry"
      addLabel={individual ? 'Add experience' : 'Add milestone'}
      empty={{ title: 'Nothing dated yet', reason: 'With dates, roles and organizations your agent can answer career questions with specifics.' }}
      items={profile.timeline}
      nameOf={(entry) => entry.label}
      layout="story"
      renderEntry={(entry) => <TimelineEntry entry={entry} />}
      makeEmpty={() => emptyTimelineEntry(entityType)}
      problemsOf={timelineProblems}
      renderFields={(fields) => <TimelineFields {...fields} entityType={entityType} full />}
      onChange={(timeline) => save({ timeline })}
      onChangeWithUndo={(message, timeline, previous) => saveWithUndo(message, { timeline }, { timeline: previous })}
    />
  );
}
