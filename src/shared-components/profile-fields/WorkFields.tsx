import type { EntityType, WorkEntryDto } from '@typings/profileApi';
import { InputField, SelectField, TextareaField } from '@shared-components/ui';
import { UrlField } from '@shared-components/forms/UrlField';
import { workTypesFor } from '@app/lib/profile/options';
import type { EntryFields } from './TimelineFields';

/** The part of a work every screen asks for. The dashboard adds media, stages and the rest around it. */
export function WorkFields({ value, update, problems, entityType }: EntryFields<WorkEntryDto> & { entityType: EntityType }) {
  return (
    <>
      <InputField label="Name" value={value.name} error={problems.name} onChange={(event) => update({ name: event.target.value })} />
      <div className="pv-form-row">
        <SelectField label="Type" options={workTypesFor(entityType)} value={value.type} onChange={(type) => update({ type })} />
        <InputField label="Date" type="month" hint="When it shipped or started" value={value.date} error={problems.date} onChange={(event) => update({ date: event.target.value })} />
      </div>
      <InputField label="One-liner" optional maxLength={120} value={value.tagline ?? ''} onChange={(event) => update({ tagline: event.target.value || null })} />
      <TextareaField label="Description" optional rows={4} hint="The problem, what you did, the result. Your agent quotes from this." value={value.description} onChange={(event) => update({ description: event.target.value })} />
      <UrlField label="Link" optional value={value.url} error={problems.url} onChange={(url) => update({ url })} />
    </>
  );
}
