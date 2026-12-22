import type { MediaEntryDto } from '@typings/profileApi';
import { InputField, Segmented } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { UrlField } from '@shared-components/forms/UrlField';
import { entityCopy, sectionLabel } from '@app/lib/profile/entityCopy';
import { emptyMedia } from '@app/lib/profile/entryFactories';
import { labelFor, MEDIA_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { mediaProblems } from '@app/lib/profile/validation';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';
import { ClipText, Thumbnail } from './ProofParts';

const TYPE_OPTIONS = toOptions(MEDIA_TYPE_LABELS);

function MediaFields({ value, update, problems }: EntryFieldsProps<MediaEntryDto>) {
  const image = value.type === 'image';
  return (
    <>
      {/* The type is chosen first: switching later would throw the file or link away. */}
      {value.url ? (
        <p className="pv-settings-note">
          {labelFor(MEDIA_TYPE_LABELS, value.type)}. {image ? 'Remove it to add a video instead.' : 'Clear the link to add an image instead.'}
        </p>
      ) : (
        <Segmented label="Type" options={TYPE_OPTIONS} value={value.type} onChange={(type) => update({ type })} />
      )}
      {image ? (
        <ImageField label="Image" kind="galleryImage" shape="wide" value={value.url || null} onChange={(url) => update({ url: url ?? '' })} />
      ) : (
        <UrlField label="Video link" value={value.url} error={problems.url} onChange={(url) => update({ url: url ?? '' })} />
      )}
      <InputField label="Caption" optional hint="What it shows. Your agent can only describe what you write here." value={value.caption ?? ''} onChange={(event) => update({ caption: event.target.value || null })} />
      <InputField label="Category" optional value={value.category ?? ''} onChange={(event) => update({ category: event.target.value || null })} />
    </>
  );
}

/** The gallery: uploaded images and links to videos. */
export function MediaSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;
  const whose = entityType === 'individual' ? 'your work' : `your ${entityCopy(entityType).noun}`;

  return (
    <CollectionEditor
      title={sectionLabel('media', entityType)}
      description="Images appear on a gallery slide. Video links are only mentioned."
      noun="item"
      addLabel="Add image or video"
      empty={{ title: 'No images yet', reason: `Pictures of ${whose} give your agent something to show while it talks about it.` }}
      items={profile.media}
      // Blank only while there is nothing to name, so a new entry is titled as new.
      nameOf={(entry) => entry.caption || (entry.url ? `Untitled ${entry.type}` : '')}
      columns={[
        { header: 'Preview', cell: (entry) => <Thumbnail src={entry.type === 'image' ? entry.url : ''} label={labelFor(MEDIA_TYPE_LABELS, entry.type)} /> },
        { header: 'Type', cell: (entry) => labelFor(MEDIA_TYPE_LABELS, entry.type) },
        { header: 'Category', secondary: true, cell: (entry) => <ClipText text={entry.category} /> },
      ]}
      makeEmpty={emptyMedia}
      problemsOf={mediaProblems}
      renderFields={(fields) => <MediaFields {...fields} />}
      onChange={(media) => save({ media })}
      onChangeWithUndo={(message, media, previous) => saveWithUndo(message, { media }, { media: previous })}
    />
  );
}
