import { useState } from 'react';
import type { CapabilityEntryDto, CapabilityProficiency, EntityType } from '@typings/profileApi';
import { Chip, InputField, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptyCapability } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { PROFICIENCY_LABELS, toOptions, type Option } from '@app/lib/profile/options';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { EmptyText } from '../components/EntryList';
import { useSectionForm } from '../hooks/useSectionForm';
import type { SectionProps } from './types';

type ProficiencyChoice = CapabilityProficiency | '';

const PROFICIENCY_OPTIONS: Option<ProficiencyChoice>[] = [
  { value: '', label: 'Not set' },
  ...toOptions(PROFICIENCY_LABELS),
];

export function CapabilitiesSection({ profile, save }: SectionProps) {
  const entityType = profile.identity.entityType;
  const copy = entityCopy(entityType);

  return (
    <EditableSection
      title={copy.capabilities}
      description={entityType === 'individual'
        ? 'Expertise your agent can speak to with confidence.'
        : 'Strengths and features your agent can explain to visitors.'}
      view={
        profile.capabilities.length === 0 ? (
          <EmptyText>No {copy.capability}s yet — add some so your agent can speak to them.</EmptyText>
        ) : (
          <div className="pv-chips">
            {profile.capabilities.map((capability, index) => (
              <Chip key={`${capability.name}-${index}`} icon="spark">
                {capability.name}{capability.proficiency ? ` · ${PROFICIENCY_LABELS[capability.proficiency]}` : ''}
              </Chip>
            ))}
          </div>
        )
      }
      edit={({ done }) => <CapabilitiesEdit initial={profile.capabilities} entityType={entityType} save={save} done={done} />}
    />
  );
}

function CapabilitiesEdit({ initial, entityType, save, done }: {
  initial: CapabilityEntryDto[];
  entityType: EntityType;
  save: SectionProps['save'];
  done: () => void;
}) {
  const [items, setItems] = useState<CapabilityEntryDto[]>(initial);
  const form = useSectionForm(save, done);
  const copy = entityCopy(entityType);
  const individual = entityType === 'individual';

  return (
    <form className="pv-form" onSubmit={form.submit(() => ({ capabilities: items.filter((item) => item.name.trim().length > 0) }))}>
      <RepeatableList
        items={items}
        onChange={setItems}
        makeEmpty={() => emptyCapability()}
        addLabel={`Add a ${copy.capability}`}
        itemNoun={copy.capability}
        emptyHint={`No ${copy.capability}s yet.`}
        renderItem={(item, update, index) => (
          <>
            <div className="pv-form-row">
              <InputField label="Name" placeholder="e.g. React" value={item.name} onChange={(event) => update({ name: event.target.value })} aria-label={`${copy.capability} ${index + 1} name`} />
              <InputField label="Category" optional value={item.category ?? ''} onChange={(event) => update({ category: event.target.value || null })} aria-label={`${copy.capability} ${index + 1} category`} />
            </div>
            {individual ? (
              <div className="pv-form-row">
                <SelectField
                  label="Level"
                  options={PROFICIENCY_OPTIONS}
                  value={(item.proficiency ?? '') as ProficiencyChoice}
                  onChange={(next) => update({ proficiency: next === '' ? null : next })}
                />
                <InputField
                  label="Years"
                  optional
                  type="number"
                  min={0}
                  value={item.yearsOfExperience ?? ''}
                  onChange={(event) => update({ yearsOfExperience: event.target.value === '' ? null : Number(event.target.value) })}
                />
              </div>
            ) : null}
            <TextareaField label="Description" optional rows={2} value={item.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
          </>
        )}
      />
      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}
