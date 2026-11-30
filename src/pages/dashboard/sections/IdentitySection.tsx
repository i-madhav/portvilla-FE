import { useState } from 'react';
import type { EntityType, IdentitySection as IdentityData } from '@typings/profileApi';
import { InputField, SelectField, TextareaField } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { ENTITY_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { orNull } from '@app/lib/ui/formHelpers';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { KeyValue, KeyValueList } from '../components/KeyValue';
import { useSectionForm } from '../hooks/useSectionForm';
import type { SectionProps } from './types';

const ENTITY_OPTIONS = toOptions(ENTITY_TYPE_LABELS);
const foundedOrBornLabel = (type: EntityType) => (type === 'individual' ? 'Born' : 'Founded');

export function IdentitySection({ profile, save }: SectionProps) {
  const id = profile.identity;

  return (
    <EditableSection
      title="Identity"
      description="The first thing visitors and your agent know about you."
      view={
        <KeyValueList>
          <KeyValue label="Profile image" value={id.primaryImage ? <img className="pv-kv-thumb" src={mediaUrl(id.primaryImage, 't')} alt="" /> : null} />
          <KeyValue label="Cover image" value={id.coverImage ? <img className="pv-kv-thumb" data-shape="wide" src={mediaUrl(id.coverImage, 't')} alt="" /> : null} />
          <KeyValue label="Name" value={id.name} />
          <KeyValue label="Type" value={ENTITY_TYPE_LABELS[id.entityType]} />
          <KeyValue label="Tagline" value={id.tagline} />
          <KeyValue label="Bio" value={id.bio} />
          <KeyValue label="About" value={id.about} />
          <KeyValue label="Location" value={id.location} />
          <KeyValue label={foundedOrBornLabel(id.entityType)} value={id.foundedOrBorn} />
          <KeyValue label="Industry" value={id.industry} />
          <KeyValue label="Availability" value={id.availability} />
        </KeyValueList>
      }
      edit={({ done }) => <IdentityEdit id={id} save={save} done={done} />}
    />
  );
}

interface Draft {
  name: string;
  entityType: EntityType;
  tagline: string;
  bio: string;
  about: string;
  location: string;
  foundedOrBorn: string;
  industry: string;
  availability: string;
  primaryImage: string | null;
  coverImage: string | null;
}

function IdentityEdit({ id, save, done }: { id: IdentityData; save: SectionProps['save']; done: () => void }) {
  const [draft, setDraft] = useState<Draft>({
    name: id.name,
    entityType: id.entityType,
    tagline: id.tagline ?? '',
    bio: id.bio ?? '',
    about: id.about ?? '',
    location: id.location ?? '',
    foundedOrBorn: id.foundedOrBorn ?? '',
    industry: id.industry ?? '',
    availability: id.availability ?? '',
    primaryImage: id.primaryImage,
    coverImage: id.coverImage,
  });
  const form = useSectionForm(save, done);
  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const nameMissing = !draft.name.trim();

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => nameMissing ? null : ({
        identity: {
          name: draft.name.trim(),
          entityType: draft.entityType,
          tagline: orNull(draft.tagline),
          bio: orNull(draft.bio),
          about: orNull(draft.about),
          location: orNull(draft.location),
          foundedOrBorn: orNull(draft.foundedOrBorn),
          industry: orNull(draft.industry),
          availability: orNull(draft.availability),
          // Sent only when changed: a legacy `/uploads/…` path from the old
          // endpoint is not a URL, and re-sending it would fail the whole save.
          ...(draft.primaryImage !== id.primaryImage ? { primaryImage: draft.primaryImage } : {}),
          ...(draft.coverImage !== id.coverImage ? { coverImage: draft.coverImage } : {}),
        },
      }))}
    >
      <div className="pv-form-row">
        <ImageField label="Profile image" optional kind="profileImage" value={draft.primaryImage} onChange={set('primaryImage')} />
        <ImageField label="Cover image" optional kind="coverImage" shape="wide" value={draft.coverImage} onChange={set('coverImage')} />
      </div>
      <SelectField label="This profile is for" options={ENTITY_OPTIONS} value={draft.entityType} onChange={set('entityType')} />
      <InputField label="Name" required value={draft.name} onChange={(event) => set('name')(event.target.value)} error={nameMissing ? 'A name is required.' : null} />
      <InputField label="Tagline" optional maxLength={120} value={draft.tagline} onChange={(event) => set('tagline')(event.target.value)} hint="One line your agent can use to explain what you do." />
      <TextareaField label="Bio" optional rows={2} maxLength={500} value={draft.bio} onChange={(event) => set('bio')(event.target.value)} />
      <TextareaField label="About" optional rows={4} maxLength={2000} value={draft.about} onChange={(event) => set('about')(event.target.value)} />
      <div className="pv-form-row">
        <InputField label="Location" optional value={draft.location} onChange={(event) => set('location')(event.target.value)} />
        <InputField label="Industry" optional value={draft.industry} onChange={(event) => set('industry')(event.target.value)} />
      </div>
      <div className="pv-form-row">
        <InputField label={foundedOrBornLabel(draft.entityType)} optional placeholder="2019" value={draft.foundedOrBorn} onChange={(event) => set('foundedOrBorn')(event.target.value)} />
        <InputField label="Availability" optional placeholder="Open to freelance" value={draft.availability} onChange={(event) => set('availability')(event.target.value)} />
      </div>
      <EditActions onCancel={done} saving={form.saving} disabled={nameMissing} />
    </form>
  );
}
