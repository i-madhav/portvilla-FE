import type { TestimonialEntryDto } from '@typings/profileApi';
import { CheckboxField, InputField, Tag, TextareaField } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { entityCopy, sectionLabel } from '@app/lib/profile/entityCopy';
import { emptyTestimonial } from '@app/lib/profile/entryFactories';
import { labelFor, RELATIONSHIP_LABELS } from '@app/lib/profile/options';
import { initialsOf } from '@app/lib/format';
import { testimonialProblems } from '@app/lib/profile/validation';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';
import { EntryImage, EnumField } from './ProofParts';

function TestimonialFields({ value, update, problems }: EntryFieldsProps<TestimonialEntryDto>) {
  return (
    <>
      <TextareaField label="Quote" rows={6} hint="Their words, as they said them." value={value.text} error={problems.text} onChange={(event) => update({ text: event.target.value })} />
      <InputField label="Who said it" value={value.author} error={problems.author} onChange={(event) => update({ author: event.target.value })} />
      <div className="pv-form-row">
        <InputField label="Their role" optional value={value.role ?? ''} onChange={(event) => update({ role: event.target.value || null })} />
        <InputField label="Organization" optional value={value.organization ?? ''} onChange={(event) => update({ organization: event.target.value || null })} />
      </div>
      <EnumField label="Relationship" labels={RELATIONSHIP_LABELS} value={value.relationship} onChange={(relationship) => update({ relationship })} />
      <ImageField label="Their photo" optional kind="profileImage" value={value.avatarUrl} onChange={(avatarUrl) => update({ avatarUrl })} />
      <CheckboxField label="Feature this quote" checked={value.featured} onChange={(event) => update({ featured: event.target.checked })} />
    </>
  );
}

function TestimonialEntry({ entry }: { entry: TestimonialEntryDto }) {
  return (
    <>
      <span className="pv-entry-quote">“{entry.text}”</span>
      <span className="pv-entry-person">
        <EntryImage src={entry.avatarUrl} shape="face" fallback={initialsOf(entry.author)} />
        <span>
          <span className="pv-entry-name">{entry.author}</span>
          <span className="pv-entry-meta">
            {[entry.role, entry.organization].filter(Boolean).join(', ') || labelFor(RELATIONSHIP_LABELS, entry.relationship)}
          </span>
        </span>
        {entry.featured ? <Tag tone="accent">Featured</Tag> : null}
      </span>
    </>
  );
}

/** What other people have said. */
export function TestimonialsSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;
  const who = entityType === 'individual' ? 'you' : `your ${entityCopy(entityType).noun}`;

  return (
    <CollectionEditor
      title={sectionLabel('testimonials', entityType)}
      description="Quotes you have permission to share. Your agent can repeat them to visitors."
      noun="testimonial"
      addLabel="Add testimonial"
      empty={{ title: 'No testimonials yet', reason: `When a visitor asks what it is like to work with ${who}, your agent can answer in someone else’s words.` }}
      items={profile.testimonials}
      nameOf={(entry) => entry.author}
      layout="cards"
      renderEntry={(entry) => <TestimonialEntry entry={entry} />}
      makeEmpty={emptyTestimonial}
      problemsOf={testimonialProblems}
      renderFields={(fields) => <TestimonialFields {...fields} />}
      onChange={(testimonials) => save({ testimonials })}
      onChangeWithUndo={(message, testimonials, previous) => saveWithUndo(message, { testimonials }, { testimonials: previous })}
    />
  );
}
