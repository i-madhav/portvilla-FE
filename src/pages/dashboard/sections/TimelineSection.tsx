import { useState } from 'react';
import type { EntityType, TimelineEntryDto } from '@typings/profileApi';
import { CheckboxField, InputField, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptyTimelineEntry } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { timelineCategoriesFor } from '@app/lib/profile/options';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { EmptyText, Entry, EntryList } from '../components/EntryList';
import { useSectionForm } from '../hooks/useSectionForm';
import type { SectionProps } from './types';
import { ImageField } from '@shared-components/forms/ImageField';

const range = (entry: TimelineEntryDto) => `${entry.date}${entry.endDate ? ` – ${entry.endDate}` : ' – present'}`;

export function TimelineSection({ profile, save }: SectionProps) {
  const entityType = profile.identity.entityType;
  const copy = entityCopy(entityType);

  return (
    <EditableSection
      title={copy.timeline}
      description={entityType === 'individual'
        ? 'Roles, education, certifications, and career highlights.'
        : 'Dated launches, awards, certifications, and moments that shaped the story.'}
      view={
        profile.timeline.length === 0 ? (
          <EmptyText>Nothing dated yet. Add a role, a launch, or a moment that mattered.</EmptyText>
        ) : (
          <EntryList>
            {profile.timeline.map((entry, index) => (
              <Entry
                key={entry.key ?? index}
                title={entry.label}
                meta={[entry.organization, range(entry)].filter(Boolean).join(' · ')}
                description={entry.description}
                href={entry.url}
              />
            ))}
          </EntryList>
        )
      }
      edit={({ done }) => <TimelineEdit initial={profile.timeline} entityType={entityType} save={save} done={done} />}
    />
  );
}

function TimelineEdit({ initial, entityType, save, done }: {
  initial: TimelineEntryDto[];
  entityType: EntityType;
  save: SectionProps['save'];
  done: () => void;
}) {
  const [items, setItems] = useState<TimelineEntryDto[]>(initial);
  const form = useSectionForm(save, done);
  const categories = timelineCategoriesFor(entityType);

  return (
    <form className="pv-form" onSubmit={form.submit(() => ({ timeline: items.filter((entry) => entry.label.trim() && entry.date.trim()) }))}>
      <RepeatableList
        items={items}
        onChange={setItems}
        makeEmpty={() => emptyTimelineEntry(entityType)}
        addLabel={entityType === 'individual' ? 'Add experience' : 'Add a milestone'}
        emptyHint="No entries yet."
        renderItem={(item, update) => (
          <>
            <div className="pv-form-row">
              <SelectField label="Type" options={categories} value={item.category} onChange={(category) => update({ category })} />
              <InputField label="Organization" optional value={item.organization ?? ''} onChange={(event) => update({ organization: event.target.value || null })} />
            </div>
            <ImageField label="Organization logo" optional kind="logo" value={item.organizationLogoUrl} onChange={(organizationLogoUrl) => update({ organizationLogoUrl })} />
            <InputField label="Title" value={item.label} onChange={(event) => update({ label: event.target.value })} />
            <div className="pv-form-row">
              <InputField label="Start" type="month" value={item.date} onChange={(event) => update({ date: event.target.value })} />
              <InputField label="End" type="month" optional hint="Leave blank if current" value={item.endDate ?? ''} onChange={(event) => update({ endDate: event.target.value || null })} />
            </div>
            <TextareaField label="Description" optional rows={2} value={item.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
            <div className="pv-form-row">
              <InputField label="Link" optional type="url" placeholder="https://…" value={item.url ?? ''} onChange={(event) => update({ url: event.target.value || null })} />
              <CheckboxField label="Highlight this entry" checked={item.highlight} onChange={(event) => update({ highlight: event.target.checked })} />
            </div>
          </>
        )}
      />
      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}
