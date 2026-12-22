import type { ContentEntryDto } from '@typings/profileApi';
import { CheckboxField, InputField, TextareaField } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { UrlField } from '@shared-components/forms/UrlField';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { emptyContent } from '@app/lib/profile/entryFactories';
import { CONTENT_TYPE_LABELS, labelFor } from '@app/lib/profile/options';
import { contentProblems } from '@app/lib/profile/validation';
import { formatMonth } from '@app/lib/format';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';
import { TagsField } from '@shared-components/forms/TagsField';
import { EnumField } from './ProofParts';

function ContentFields({ value, update, problems }: EntryFieldsProps<ContentEntryDto>) {
  return (
    <>
      <InputField label="Title" value={value.title} error={problems.title} onChange={(event) => update({ title: event.target.value })} />
      <UrlField label="Link" value={value.url} error={problems.url} onChange={(url) => update({ url: url ?? '' })} />
      <div className="pv-form-row">
        <EnumField label="Type" labels={CONTENT_TYPE_LABELS} value={value.type} onChange={(type) => update({ type })} />
        <InputField label="Date" optional type="month" value={value.date ?? ''} onChange={(event) => update({ date: event.target.value || null })} />
      </div>
      <TextareaField label="Description" optional rows={4} hint="What it covers. Your agent uses this to pick what to recommend." value={value.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
      <ImageField label="Thumbnail" optional kind="featureImage" shape="wide" value={value.thumbnailUrl} onChange={(thumbnailUrl) => update({ thumbnailUrl })} />
      <TagsField label="Tags" values={value.tags} onChange={(tags) => update({ tags })} />
      <CheckboxField label="Feature this" checked={value.featured} onChange={(event) => update({ featured: event.target.checked })} />
    </>
  );
}

/** Writing, talks and other published work. */
export function ContentSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;
  const individual = entityType === 'individual';

  return (
    <CollectionEditor
      title={sectionLabel('content', entityType)}
      description="Articles, talks, videos and courses your agent can recommend."
      noun="item"
      addLabel="Add writing or talk"
      empty={{
        title: 'Nothing published yet',
        reason: individual
          ? 'When a visitor wants to go deeper on a topic, your agent can point them to what you wrote or presented.'
          : 'When a visitor wants to go deeper on a topic, your agent can point them to your posts, talks and guides.',
      }}
      items={profile.content}
      nameOf={(entry) => entry.title}
      columns={[
        { header: 'Type', cell: (entry) => labelFor(CONTENT_TYPE_LABELS, entry.type) },
        { header: 'Date', secondary: true, numeric: true, cell: (entry) => (entry.date ? formatMonth(entry.date) : '—') },
        { header: 'Featured', secondary: true, cell: (entry) => (entry.featured ? 'Yes' : '—') },
      ]}
      makeEmpty={emptyContent}
      problemsOf={contentProblems}
      renderFields={(fields) => <ContentFields {...fields} />}
      onChange={(content) => save({ content })}
      onChangeWithUndo={(message, content, previous) => saveWithUndo(message, { content }, { content: previous })}
    />
  );
}
