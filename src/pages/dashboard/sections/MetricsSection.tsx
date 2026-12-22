import type { MetricEntryDto } from '@typings/profileApi';
import { InputField, TextareaField } from '@shared-components/ui';
import { entityCopy, sectionLabel } from '@app/lib/profile/entityCopy';
import { emptyMetric } from '@app/lib/profile/entryFactories';
import { metricProblems } from '@app/lib/profile/validation';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';

/** The number and what it counts, in the order a visitor hears them. */
const spoken = (entry: MetricEntryDto) => [entry.value, entry.label].filter(Boolean).join(' ');

function MetricFields({ value, update, problems }: EntryFieldsProps<MetricEntryDto>) {
  return (
    <>
      <div className="pv-form-row">
        <InputField label="Number" placeholder="5k+" value={value.value} error={problems.value} onChange={(event) => update({ value: event.target.value })} />
        <InputField label="What it measures" placeholder="active users" value={value.label} error={problems.label} onChange={(event) => update({ label: event.target.value })} />
      </div>
      <TextareaField label="Context" optional rows={3} hint="Over what period, compared with what." value={value.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
      <InputField label="Category" optional value={value.category ?? ''} onChange={(event) => update({ category: event.target.value || null })} />
    </>
  );
}

function MetricEntry({ entry }: { entry: MetricEntryDto }) {
  return (
    <>
      <span className="pv-entry-figure">{entry.value}</span>
      <span className="pv-entry-name">{entry.label}</span>
      {entry.description ? <span className="pv-entry-text">{entry.description}</span> : null}
    </>
  );
}

/** Numbers worth quoting. */
export function MetricsSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;
  const whose = entityType === 'individual' ? 'your work' : `your ${entityCopy(entityType).noun}`;

  return (
    <CollectionEditor
      title={sectionLabel('metrics', entityType)}
      description="Numbers your agent can quote. Each is listed as a visitor hears it."
      noun="metric"
      addLabel="Add metric"
      empty={{ title: 'No numbers yet', reason: `A real figure, like users served or time saved, lets your agent back up what it says about ${whose}.` }}
      items={profile.metrics}
      nameOf={spoken}
      layout="cards"
      renderEntry={(entry) => <MetricEntry entry={entry} />}
      makeEmpty={emptyMetric}
      problemsOf={metricProblems}
      renderFields={(fields) => <MetricFields {...fields} />}
      onChange={(metrics) => save({ metrics })}
      onChangeWithUndo={(message, metrics, previous) => saveWithUndo(message, { metrics }, { metrics: previous })}
    />
  );
}
