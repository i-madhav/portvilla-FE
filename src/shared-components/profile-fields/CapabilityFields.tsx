import { useId } from 'react';
import { InputField, SelectField, TextareaField } from '@shared-components/ui';
import { PROFICIENCY_LABELS, toOptions } from '@app/lib/profile/options';
import type { CapabilityEntryDto } from '@typings/profileApi';
import type { EntryFields } from './TimelineFields';

const LEVEL_OPTIONS = [{ value: '' as const, label: 'Not set' }, ...toOptions(PROFICIENCY_LABELS)];

/** The fields of one skill, feature or capability, for setup and the dashboard alike. */
export function CapabilityFields({ value, update, problems, all, onNameBlur }: EntryFields<CapabilityEntryDto> & {
  /** The whole list, whose categories are offered again. */
  all: CapabilityEntryDto[];
  onNameBlur: () => void;
}) {
  const categoriesId = useId();
  const categories = [...new Set(all.flatMap((item) => item.category || []))];

  return (
    <>
      <InputField label="Name" value={value.name} error={problems.name} onChange={(event) => update({ name: event.target.value })} onBlur={onNameBlur} />
      <div className="pv-form-row">
        <SelectField
          label="Level"
          optional
          options={LEVEL_OPTIONS}
          value={value.proficiency ?? ''}
          onChange={(level) => update({ proficiency: level || null })}
        />
        <InputField
          label="Years"
          optional
          inputMode="numeric"
          value={value.yearsOfExperience ?? ''}
          error={problems.yearsOfExperience}
          onChange={(event) => {
            const digits = event.target.value.split('.')[0].replace(/\D/g, '').slice(0, 2);
            update({ yearsOfExperience: digits ? Number(digits) : null });
          }}
        />
      </div>
      <InputField
        label="Category"
        optional
        list={categoriesId}
        hint="Groups related ones together, like “Design” or “Cloud”."
        value={value.category ?? ''}
        onChange={(event) => update({ category: event.target.value || null })}
      />
      <datalist id={categoriesId}>
        {categories.map((category) => <option key={category} value={category} />)}
      </datalist>
      <TextareaField
        label="Description"
        optional
        rows={2}
        value={value.description ?? ''}
        onChange={(event) => update({ description: event.target.value || null })}
      />
    </>
  );
}
