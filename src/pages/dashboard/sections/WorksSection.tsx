import { useState } from 'react';
import type { EntityType, WorkEntryDto } from '@typings/profileApi';
import { STAGE_SUMMARY_MAX_LENGTH } from '@typings/profileApi';
import { CheckboxField, Field, InputField, Notice, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { ChipInput } from '@shared-components/forms/ChipInput';
import { ImageField } from '@shared-components/forms/ImageField';
import { emptyWork } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { WORK_STATUS_LABELS, toOptions, workTypesFor } from '@app/lib/profile/options';
import { arrayToCsv, csvToArray } from '@app/lib/ui/formHelpers';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { EmptyText, Entry, EntryList } from '../components/EntryList';
import { useSectionForm } from '../hooks/useSectionForm';
import { isHotspotComplete } from '../lib/hotspots';
import { ScreenshotsEditor } from './ScreenshotsEditor';
import { StagesEditor } from './StagesEditor';
import type { SectionProps } from './types';

const STATUS_OPTIONS = toOptions(WORK_STATUS_LABELS);

export function WorksSection({ profile, save }: SectionProps) {
  const entityType = profile.identity.entityType;
  const copy = entityCopy(entityType);

  return (
    <EditableSection
      title={copy.works}
      description="Concrete examples your agent can use to support the story."
      view={
        profile.works.length === 0 ? (
          <EmptyText>No work added yet. Even one strong example gives your agent a lot to work with.</EmptyText>
        ) : (
          <EntryList>
            {profile.works.map((work, index) => (
              <Entry
                key={work.key ?? index}
                title={work.name}
                meta={work.stages.length > 0
                  ? `${work.stages.length}-part story · ${work.stages.map((stage) => stage.label).filter(Boolean).join(' → ')}`
                  : work.tagline ?? undefined}
                description={work.description}
                chips={work.technologies}
                href={work.url}
              />
            ))}
          </EntryList>
        )
      }
      edit={({ done }) => <WorksEdit initial={profile.works} entityType={entityType} save={save} done={done} />}
    />
  );
}

function WorksEdit({ initial, entityType, save, done }: {
  initial: WorkEntryDto[];
  entityType: EntityType;
  save: SectionProps['save'];
  done: () => void;
}) {
  const [items, setItems] = useState<WorkEntryDto[]>(initial);
  const form = useSectionForm(save, done);
  const copy = entityCopy(entityType);
  const types = workTypesFor(entityType);
  // The API caps a spoken line and rejects the whole PATCH past it. Catching it
  // here keeps the save from failing with a toast that names nothing.
  const hasOverlongSummary = items.some((work) => work.stages.some((stage) => stage.summary.length > STAGE_SUMMARY_MAX_LENGTH));
  // The API now requires a date on every work — a product with no time anchor
  // isn't narratable as part of an arc. Caught here for the same reason.
  const hasMissingDate = items.some((work) => work.name.trim().length > 0 && !work.date.trim());
  // Every hotspot needs a label and a note; the API rejects the PATCH otherwise.
  const hasIncompleteHotspot = items.some((work) =>
    work.screenshots.some((shot) => (shot.hotspots ?? []).some((hotspot) => !isHotspotComplete(hotspot))));

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => ({
        works: items
          .filter((work) => work.name.trim().length > 0)
          // A part with nothing to say is not a part. Dropping it here keeps an
          // abandoned "add" from becoming a silent gap in the agent's story.
          .map((work) => ({
            ...work,
            stages: work.stages.filter((stage) => stage.label.trim() && stage.summary.trim()),
            // A screenshot row the owner added but never uploaded to is not a screenshot.
            screenshots: work.screenshots.filter((shot) => shot.url),
          })),
      }))}
    >
      <RepeatableList
        items={items}
        onChange={setItems}
        makeEmpty={() => emptyWork(entityType)}
        addLabel={copy.addWork}
        itemNoun="work"
        emptyHint="No work added yet."
        renderItem={(item, update, index) => (
          <>
            <div className="pv-form-row">
              <SelectField label="Type" options={types} value={item.type} onChange={(type) => update({ type })} />
              <InputField label="Name" value={item.name} onChange={(event) => update({ name: event.target.value })} />
            </div>
            <InputField label="One-liner" optional maxLength={120} value={item.tagline ?? ''} onChange={(event) => update({ tagline: event.target.value || null })} />
            <TextareaField label="Description" rows={3} value={item.description} onChange={(event) => update({ description: event.target.value })} />
            <ImageField label="Cover image" optional kind="workImage" shape="wide" value={item.coverImage} onChange={(coverImage) => update({ coverImage })} />
            <div className="pv-field-chrome">
              <span className="pv-label">Screenshots <span className="pv-label-optional">optional</span></span>
              <ScreenshotsEditor screenshots={item.screenshots} onChange={(screenshots) => update({ screenshots })} />
            </div>
            <div className="pv-form-row">
              <InputField label="Link" optional type="url" placeholder="https://…" value={item.url ?? ''} onChange={(event) => update({ url: event.target.value || null })} />
              <InputField label="Repository" optional type="url" placeholder="https://github.com/…" value={item.repoUrl ?? ''} onChange={(event) => update({ repoUrl: event.target.value || null })} />
            </div>
            <Field label="Built with" optional>
              {() => (
                <ChipInput ariaLabel={`Technologies for ${item.name || `work ${index + 1}`}`} values={item.technologies} onChange={(technologies) => update({ technologies })} placeholder="TypeScript, Postgres…" />
              )}
            </Field>
            <Field label="Tags" optional>
              {() => (
                <ChipInput ariaLabel={`Tags for ${item.name || `work ${index + 1}`}`} values={item.tags} onChange={(tags) => update({ tags })} placeholder="design-system, fintech…" />
              )}
            </Field>
            <InputField label="Highlights" optional hint="Comma-separated. Short, concrete outcomes." placeholder="Shipped in 6 weeks, 10k users in month one" value={arrayToCsv(item.highlights)} onChange={(event) => update({ highlights: csvToArray(event.target.value) })} />
            <div className="pv-form-row">
              <SelectField label="Status" options={STATUS_OPTIONS} value={item.status} onChange={(status) => update({ status })} />
              <InputField
                label="Date"
                type="month"
                value={item.date}
                error={item.name.trim() && !item.date.trim() ? 'Required — needed to place this on the timeline.' : undefined}
                onChange={(event) => update({ date: event.target.value })}
              />
              <CheckboxField label="Featured" checked={item.featured} onChange={(event) => update({ featured: event.target.checked })} />
            </div>
            <StagesEditor stages={item.stages} onChange={(stages) => update({ stages })} workLabel={item.name || `Work ${index + 1}`} />
          </>
        )}
      />
      {hasIncompleteHotspot ? (
        <Notice>Give every hotspot a name and a line for your agent before saving — or remove the ones you don’t need.</Notice>
      ) : null}
      <EditActions onCancel={done} saving={form.saving} disabled={hasOverlongSummary || hasMissingDate || hasIncompleteHotspot} />
    </form>
  );
}
