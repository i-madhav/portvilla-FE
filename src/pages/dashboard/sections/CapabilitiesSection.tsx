import type { CapabilityEntryDto } from '@typings/profileApi';
import { ChipInput } from '@shared-components/forms/ChipInput';
import { CapabilityFields } from '@shared-components/profile-fields/CapabilityFields';
import { emptyCapability } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { PROFICIENCY_LABELS } from '@app/lib/profile/options';
import { capabilityProblems, MAX_ENTRIES } from '@app/lib/profile/validation';
import { CollectionEditor } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';

function CapabilityEntry({ entry }: { entry: CapabilityEntryDto }) {
  const years = entry.yearsOfExperience;
  const facts = [
    entry.proficiency ? PROFICIENCY_LABELS[entry.proficiency] : null,
    years ? `${years} ${years === 1 ? 'year' : 'years'}` : null,
    entry.category,
  ].filter(Boolean).join(' · ');
  return (
    <>
      <span className="pv-entry-name">{entry.name}</span>
      {facts ? <span className="pv-entry-meta">{facts}</span> : null}
      {entry.description ? <span className="pv-entry-text">{entry.description}</span> : null}
    </>
  );
}

/** What the agent can speak to. Names go in fast; level and detail are edited per row. */
export function CapabilitiesSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;
  const copy = entityCopy(entityType);
  const one = copy.capability;
  const many = copy.capabilityPlural;
  const items = profile.capabilities;

  // Advice, not a refusal: the entry is already saved under this name.
  const repeats = (name: string) => {
    const wanted = name.trim().toLowerCase();
    return items.filter((item) => item.name.trim().toLowerCase() === wanted).length > 1;
  };

  return (
    <CollectionEditor
      title={copy.capabilities}
      description={entityType === 'individual'
        ? 'What your agent can speak to with confidence.'
        : 'Strengths your agent can explain to visitors.'}
      noun={one}
      addLabel={`Add ${one}`}
      empty={{ title: `No ${many} yet`, reason: `Your agent only talks about what you add. Type names in the box above, or add one ${one} with its detail.` }}
      quickAdd={(
        <ChipInput
          label={`Add ${many} by name`}
          values={items.map((item) => item.name)}
          max={MAX_ENTRIES}
          onAdd={(names) => saveWithUndo(
            names.length === 1 ? `Added ${names[0]}` : `Added ${names.length} ${many}`,
            { capabilities: [...items, ...names.map(emptyCapability)] },
            { capabilities: items },
          )}
        />
      )}
      items={items}
      nameOf={(entry) => entry.name}
      layout="cards"
      renderEntry={(entry) => <CapabilityEntry entry={entry} />}
      makeEmpty={() => emptyCapability()}
      problemsOf={capabilityProblems}
      renderFields={({ value, update, problems }) => (
        <CapabilityFields
          value={value}
          update={update}
          problems={repeats(value.name) ? { ...problems, name: `Another ${one} already has this name.` } : problems}
          all={items}
          onNameBlur={() => { if (value.name !== value.name.trim()) update({ name: value.name.trim() }); }}
        />
      )}
      onChange={(capabilities) => save({ capabilities })}
      onChangeWithUndo={(message, capabilities, previous) => saveWithUndo(message, { capabilities }, { capabilities: previous })}
    />
  );
}
