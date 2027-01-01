import type { EntityType, TimelineEntryDto } from '@typings/profileApi';
import { CheckboxField, InputField, SelectField, TextareaField } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { UrlField } from '@shared-components/forms/UrlField';
import { timelineCategoriesFor } from '@app/lib/profile/options';
import type { Problems } from '@app/lib/profile/validation';

export interface EntryFields<T> {
  value: T;
  update: (patch: Partial<T>) => void;
  problems: Problems<T>;
}

/**
 * The fields of one timeline entry, for setup and the dashboard alike. `full`
 * adds what can wait until the dashboard: logo, link and highlight.
 */
export function TimelineFields({ value, update, problems, entityType, full = false }: EntryFields<TimelineEntryDto> & {
  entityType: EntityType;
  full?: boolean;
}) {
  return (
    <>
      <InputField label="Title" value={value.label} error={problems.label} placeholder={entityType === 'individual' ? 'Senior Engineer' : 'Version 2 launched'} onChange={(event) => update({ label: event.target.value })} />
      <div className="pv-form-row">
        <SelectField label="Type" options={timelineCategoriesFor(entityType)} value={value.category} onChange={(category) => update({ category })} />
        <InputField label="Organization" optional value={value.organization ?? ''} onChange={(event) => update({ organization: event.target.value || null })} />
      </div>
      <div className="pv-form-row">
        <InputField label="Start" type="month" value={value.date} error={problems.date} onChange={(event) => update({ date: event.target.value })} />
        <InputField label="End" type="month" optional hint="Leave blank if it is still going" value={value.endDate ?? ''} error={problems.endDate} onChange={(event) => update({ endDate: event.target.value || null })} />
      </div>
      <TextareaField label="Description" optional rows={3} hint="What you did and what came of it. Your agent quotes from this." value={value.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
      {full ? (
        <>
          <ImageField label="Organization logo" optional kind="logo" value={value.organizationLogoUrl} onChange={(organizationLogoUrl) => update({ organizationLogoUrl })} />
          <UrlField label="Link" optional value={value.url} error={problems.url} onChange={(url) => update({ url })} />
          <CheckboxField label="Highlight this entry" checked={value.highlight} onChange={(event) => update({ highlight: event.target.checked })} />
        </>
      ) : null}
    </>
  );
}
