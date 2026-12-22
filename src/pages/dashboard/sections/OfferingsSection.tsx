import type { OfferingEntryDto } from '@typings/profileApi';
import { CheckboxField, Icon, InputField, Tag, TextareaField } from '@shared-components/ui';
import { UrlField } from '@shared-components/forms/UrlField';
import { entityCopy, sectionLabel } from '@app/lib/profile/entityCopy';
import { emptyOffering } from '@app/lib/profile/entryFactories';
import { offeringProblems } from '@app/lib/profile/validation';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';
import { TagsField } from '@shared-components/forms/TagsField';

function OfferingFields({ value, update, problems }: EntryFieldsProps<OfferingEntryDto>) {
  const cta = value.cta ?? { label: '', url: '' };
  // No label and no link means no button, not an unfinished one.
  const setCta = (patch: Partial<typeof cta>) => {
    const next = { ...cta, ...patch };
    update({ cta: next.label || next.url ? next : null });
  };

  return (
    <>
      <InputField label="Name" value={value.name} error={problems.name} onChange={(event) => update({ name: event.target.value })} />
      <InputField label="Price" optional placeholder="From $500, or $49 a month" hint="Your agent quotes it as written." value={value.price ?? ''} onChange={(event) => update({ price: event.target.value || null })} />
      <TextareaField label="Description" rows={4} hint="What it is, who it is for and what they get." value={value.description} error={problems.description} onChange={(event) => update({ description: event.target.value })} />
      <TagsField label="What is included" values={value.features} onChange={(features) => update({ features })} />
      <div className="pv-form-row">
        <InputField label="Button label" optional placeholder="Book a call" value={cta.label} error={problems.cta && !cta.label.trim() ? 'Add a label' : undefined} onChange={(event) => setCta({ label: event.target.value })} />
        <UrlField label="Button link" optional value={cta.url} error={problems.cta && !cta.url.trim() ? 'Add a link' : undefined} onChange={(url) => setCta({ url: url ?? '' })} />
      </div>
      <TagsField label="Tags" values={value.tags} onChange={(tags) => update({ tags })} />
      <CheckboxField label="Highlight this offering" checked={value.highlighted} onChange={(event) => update({ highlighted: event.target.checked })} />
    </>
  );
}

function OfferingEntry({ entry }: { entry: OfferingEntryDto }) {
  return (
    <>
      <span className="pv-entry-top">
        <span className="pv-entry-name">{entry.name}</span>
        {entry.highlighted ? <Tag tone="accent">Highlighted</Tag> : null}
      </span>
      <span className="pv-entry-price" data-missing={!entry.price}>{entry.price || 'No price given'}</span>
      <span className="pv-entry-text">{entry.description}</span>
      {entry.features.slice(0, 3).map((feature) => (
        <span key={feature} className="pv-entry-point"><Icon name="check" size="sm" /><span>{feature}</span></span>
      ))}
      {entry.features.length > 3 ? <span className="pv-entry-meta">{entry.features.length - 3} more included</span> : null}
    </>
  );
}

/** What can be bought or booked. */
export function OfferingsSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;
  const who = entityType === 'individual' ? 'you' : `your ${entityCopy(entityType).noun}`;

  return (
    <CollectionEditor
      title={sectionLabel('offerings', entityType)}
      description={entityType === 'product' ? 'Plans and add-ons visitors can choose.' : 'Services, products and plans visitors can ask about.'}
      noun="offering"
      addLabel={entityType === 'product' ? 'Add plan' : 'Add offering'}
      empty={{ title: 'No offerings yet', reason: `When a visitor asks what ${who} offers or what it costs, your agent answers from this list.` }}
      items={profile.offerings}
      nameOf={(entry) => entry.name}
      layout="cards"
      renderEntry={(entry) => <OfferingEntry entry={entry} />}
      makeEmpty={emptyOffering}
      problemsOf={offeringProblems}
      renderFields={(fields) => <OfferingFields {...fields} />}
      onChange={(offerings) => save({ offerings })}
      onChangeWithUndo={(message, offerings, previous) => saveWithUndo(message, { offerings }, { offerings: previous })}
    />
  );
}
