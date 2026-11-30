import { useState, type ReactNode } from 'react';
import type {
  ContentEntryDto,
  MediaEntryDto,
  MetricEntryDto,
  OfferingEntryDto,
  TeamMemberEntryDto,
  TestimonialEntryDto,
  UpdateProfilePayload,
} from '@typings/profileApi';
import { CheckboxField, Chip, InputField, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { ChipInput } from '@shared-components/forms/ChipInput';
import { ImageField } from '@shared-components/forms/ImageField';
import {
  emptyContent, emptyMedia, emptyMetric, emptyOffering, emptyTeamMember, emptyTestimonial,
} from '@app/lib/profile/entryFactories';
import { CONTENT_TYPE_LABELS, MEDIA_TYPE_LABELS, RELATIONSHIP_LABELS, toOptions } from '@app/lib/profile/options';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { EmptyText, Entry, EntryList } from '../components/EntryList';
import { useSectionForm } from '../hooks/useSectionForm';
import type { SectionProps } from './types';

export type ExtraSectionId = 'offerings' | 'metrics' | 'testimonials' | 'team' | 'media' | 'content';

interface ExtraSectionsProps extends SectionProps {
  visible: ExtraSectionId[];
}

const RELATIONSHIP_OPTIONS = toOptions(RELATIONSHIP_LABELS);
const CONTENT_OPTIONS = toOptions(CONTENT_TYPE_LABELS);
const MEDIA_OPTIONS = toOptions(MEDIA_TYPE_LABELS);

/** The less common schema sections. The parent decides which make sense for
 *  the entity type; each card here is one list editor over one profile array. */
export function ExtraSections({ profile, save, visible }: ExtraSectionsProps) {
  const show = (id: ExtraSectionId) => visible.includes(id);
  return (
    <div className="pv-stack">
      {show('offerings') ? <OfferingsCard profile={profile} save={save} /> : null}
      {show('metrics') ? <MetricsCard profile={profile} save={save} /> : null}
      {show('testimonials') ? <TestimonialsCard profile={profile} save={save} /> : null}
      {show('team') ? <TeamCard profile={profile} save={save} /> : null}
      {show('content') ? <ContentCard profile={profile} save={save} /> : null}
      {show('media') ? <MediaCard profile={profile} save={save} /> : null}
    </div>
  );
}

// ─── One list editor, six times ──────────────────────────────────────────────

interface ListEditorProps<T> {
  initial: T[];
  makeEmpty: () => T;
  addLabel: string;
  itemNoun: string;
  /** Rows the API would reject are dropped, not sent. */
  keep: (item: T) => boolean;
  toPayload: (items: T[]) => UpdateProfilePayload;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  save: SectionProps['save'];
  done: () => void;
}

/** Owns the draft list, so Cancel discards edits instead of keeping them for next time. */
function ListEditor<T>({ initial, makeEmpty, addLabel, itemNoun, keep, toPayload, render, save, done }: ListEditorProps<T>) {
  const [items, setItems] = useState<T[]>(initial);
  const form = useSectionForm(save, done);
  return (
    <form className="pv-form" onSubmit={form.submit(() => toPayload(items.filter(keep)))}>
      <RepeatableList items={items} onChange={setItems} makeEmpty={makeEmpty} addLabel={addLabel} itemNoun={itemNoun} emptyHint="Nothing added yet." renderItem={render} />
      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}

function OfferingsCard({ profile, save }: SectionProps) {
  const items = profile.offerings;
  return (
    <EditableSection
      title="Offerings"
      description="Services, products, or plans visitors can explore."
      view={items.length ? (
        <EntryList>
          {items.map((item, index) => <Entry key={item.key ?? index} title={item.name} meta={item.price ?? undefined} description={item.description} chips={item.features} href={item.cta?.url} />)}
        </EntryList>
      ) : <EmptyText>No offerings yet.</EmptyText>}
      edit={({ done }) => (
        <ListEditor<OfferingEntryDto>
          initial={items} makeEmpty={emptyOffering} addLabel="Add an offering" itemNoun="offering"
          keep={(item) => Boolean(item.name.trim() && item.description.trim())}
          toPayload={(offerings) => ({ offerings })}
          save={save} done={done}
          render={(item, update) => (
            <>
              <div className="pv-form-row">
                <InputField label="Name" value={item.name} onChange={(event) => update({ name: event.target.value })} />
                <InputField label="Price" optional placeholder="e.g. $49/mo" value={item.price ?? ''} onChange={(event) => update({ price: event.target.value || null })} />
              </div>
              <TextareaField label="Description" rows={2} value={item.description} onChange={(event) => update({ description: event.target.value })} />
              <div className="pv-field-chrome">
                <span className="pv-label">Features <span className="pv-label-optional">optional</span></span>
                <ChipInput ariaLabel={`Features of ${item.name || 'this offering'}`} values={item.features} onChange={(features) => update({ features })} placeholder="Unlimited seats, priority support…" />
              </div>
              <div className="pv-form-row">
                <InputField label="Call to action" optional placeholder="Get started" value={item.cta?.label ?? ''} onChange={(event) => update({ cta: event.target.value ? { label: event.target.value, url: item.cta?.url ?? '' } : null })} />
                <InputField label="Call to action link" optional type="url" placeholder="https://…" disabled={!item.cta?.label} value={item.cta?.url ?? ''} onChange={(event) => update({ cta: item.cta?.label ? { label: item.cta.label, url: event.target.value } : item.cta })} />
              </div>
              <CheckboxField label="Highlight this offering" checked={item.highlighted} onChange={(event) => update({ highlighted: event.target.checked })} />
            </>
          )}
        />
      )}
    />
  );
}

function MetricsCard({ profile, save }: SectionProps) {
  const items = profile.metrics;
  return (
    <EditableSection
      title="Metrics"
      description="Specific numbers that make the story credible."
      view={items.length ? (
        <div className="pv-metric-list">
          {items.map((item, index) => (
            <div key={item.key ?? index}>
              <span className="pv-metric-value pv-tabular">{item.value}</span>
              <span className="pv-small">{item.label}</span>
            </div>
          ))}
        </div>
      ) : <EmptyText>No metrics yet.</EmptyText>}
      edit={({ done }) => (
        <ListEditor<MetricEntryDto>
          initial={items} makeEmpty={emptyMetric} addLabel="Add a metric" itemNoun="metric"
          keep={(item) => Boolean(item.value.trim() && item.label.trim())}
          toPayload={(metrics) => ({ metrics })}
          save={save} done={done}
          render={(item, update) => (
            <>
              <div className="pv-form-row">
                <InputField label="Value" placeholder="e.g. 5k+" value={item.value} onChange={(event) => update({ value: event.target.value })} />
                <InputField label="Label" placeholder="e.g. Active users" value={item.label} onChange={(event) => update({ label: event.target.value })} />
              </div>
              <div className="pv-form-row">
                <InputField label="Context" optional value={item.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
                <InputField label="Category" optional value={item.category ?? ''} onChange={(event) => update({ category: event.target.value || null })} />
              </div>
            </>
          )}
        />
      )}
    />
  );
}

function TestimonialsCard({ profile, save }: SectionProps) {
  const items = profile.testimonials;
  return (
    <EditableSection
      title="Testimonials"
      description="Approved quotes your agent can show as social proof."
      view={items.length ? (
        <div className="pv-stack">
          {items.map((item, index) => (
            <blockquote className="pv-quote" key={item.key ?? index}>
              “{item.text}”
              <footer>— {item.author}{item.organization ? `, ${item.organization}` : ''}</footer>
            </blockquote>
          ))}
        </div>
      ) : <EmptyText>No testimonials yet.</EmptyText>}
      edit={({ done }) => (
        <ListEditor<TestimonialEntryDto>
          initial={items} makeEmpty={emptyTestimonial} addLabel="Add a testimonial" itemNoun="testimonial"
          keep={(item) => Boolean(item.text.trim() && item.author.trim())}
          toPayload={(testimonials) => ({ testimonials })}
          save={save} done={done}
          render={(item, update) => (
            <>
              <TextareaField label="Quote" rows={3} value={item.text} onChange={(event) => update({ text: event.target.value })} />
              <div className="pv-form-row">
                <InputField label="Author" value={item.author} onChange={(event) => update({ author: event.target.value })} />
                <InputField label="Role" optional value={item.role ?? ''} onChange={(event) => update({ role: event.target.value || null })} />
              </div>
              <div className="pv-form-row">
                <InputField label="Organization" optional value={item.organization ?? ''} onChange={(event) => update({ organization: event.target.value || null })} />
                <SelectField label="Relationship" options={RELATIONSHIP_OPTIONS} value={item.relationship} onChange={(relationship) => update({ relationship })} />
              </div>
              <ImageField label="Author photo" optional kind="profileImage" value={item.avatarUrl} onChange={(avatarUrl) => update({ avatarUrl })} />
              <CheckboxField label="Featured" checked={item.featured} onChange={(event) => update({ featured: event.target.checked })} />
            </>
          )}
        />
      )}
    />
  );
}

function TeamCard({ profile, save }: SectionProps) {
  const items = profile.team;
  return (
    <EditableSection
      title="Team"
      description="People the agent may introduce on behalf of the organization."
      view={items.length ? (
        <EntryList>
          {items.map((item, index) => <Entry key={item.key ?? index} title={item.name} meta={item.role} description={item.bio} />)}
        </EntryList>
      ) : <EmptyText>No team members yet.</EmptyText>}
      edit={({ done }) => (
        <ListEditor<TeamMemberEntryDto>
          initial={items} makeEmpty={emptyTeamMember} addLabel="Add a team member" itemNoun="team member"
          keep={(item) => Boolean(item.name.trim() && item.role.trim())}
          toPayload={(team) => ({ team })}
          save={save} done={done}
          render={(item, update) => (
            <>
              <div className="pv-form-row">
                <InputField label="Name" value={item.name} onChange={(event) => update({ name: event.target.value })} />
                <InputField label="Role" value={item.role} onChange={(event) => update({ role: event.target.value })} />
              </div>
              <TextareaField label="Bio" optional rows={2} value={item.bio ?? ''} onChange={(event) => update({ bio: event.target.value || null })} />
              <ImageField label="Photo" optional kind="profileImage" value={item.avatarUrl} onChange={(avatarUrl) => update({ avatarUrl })} />
              <div className="pv-field-chrome">
                <span className="pv-label">Links <span className="pv-label-optional">optional</span></span>
                <RepeatableList
                  items={item.links}
                  onChange={(links) => update({ links })}
                  makeEmpty={() => ({ platform: '', url: '' })}
                  addLabel="Add a link"
                  itemNoun="link"
                  renderItem={(link, updateLink) => (
                    <div className="pv-form-row">
                      <InputField label="Platform" value={link.platform} onChange={(event) => updateLink({ platform: event.target.value })} />
                      <InputField label="URL" type="url" placeholder="https://…" value={link.url} onChange={(event) => updateLink({ url: event.target.value })} />
                    </div>
                  )}
                />
              </div>
            </>
          )}
        />
      )}
    />
  );
}

function ContentCard({ profile, save }: SectionProps) {
  const items = profile.content;
  return (
    <EditableSection
      title="Published content"
      description="Writing, talks, and media the agent can recommend."
      view={items.length ? (
        <EntryList>
          {items.map((item, index) => <Entry key={item.key ?? index} title={item.title} meta={CONTENT_TYPE_LABELS[item.type]} description={item.description} href={item.url} />)}
        </EntryList>
      ) : <EmptyText>No published content yet.</EmptyText>}
      edit={({ done }) => (
        <ListEditor<ContentEntryDto>
          initial={items} makeEmpty={emptyContent} addLabel="Add content" itemNoun="item"
          keep={(item) => Boolean(item.title.trim() && item.url.trim())}
          toPayload={(content) => ({ content })}
          save={save} done={done}
          render={(item, update) => (
            <>
              <div className="pv-form-row">
                <SelectField label="Type" options={CONTENT_OPTIONS} value={item.type} onChange={(type) => update({ type })} />
                <InputField label="Title" value={item.title} onChange={(event) => update({ title: event.target.value })} />
              </div>
              <InputField label="URL" type="url" placeholder="https://…" value={item.url} onChange={(event) => update({ url: event.target.value })} />
              <TextareaField label="Description" optional rows={2} value={item.description ?? ''} onChange={(event) => update({ description: event.target.value || null })} />
              <ImageField label="Thumbnail" optional kind="featureImage" shape="wide" value={item.thumbnailUrl} onChange={(thumbnailUrl) => update({ thumbnailUrl })} />
              <div className="pv-form-row">
                <InputField label="Date" optional type="month" value={item.date ?? ''} onChange={(event) => update({ date: event.target.value || null })} />
                <CheckboxField label="Featured" checked={item.featured} onChange={(event) => update({ featured: event.target.checked })} />
              </div>
              <div className="pv-field-chrome">
                <span className="pv-label">Tags <span className="pv-label-optional">optional</span></span>
                <ChipInput ariaLabel={`Tags for ${item.title || 'this item'}`} values={item.tags} onChange={(tags) => update({ tags })} />
              </div>
            </>
          )}
        />
      )}
    />
  );
}

function MediaCard({ profile, save }: SectionProps) {
  const items = profile.media;
  return (
    <EditableSection
      title="Media"
      description="Images the agent shows as a gallery slide, and video links it can mention."
      view={items.length ? (
        <div className="pv-chips">
          {items.map((item, index) => <Chip key={item.key ?? index} icon="image">{item.caption || MEDIA_TYPE_LABELS[item.type]}</Chip>)}
        </div>
      ) : <EmptyText>No media yet.</EmptyText>}
      edit={({ done }) => (
        <ListEditor<MediaEntryDto>
          initial={items} makeEmpty={emptyMedia} addLabel="Add media" itemNoun="media item"
          keep={(item) => Boolean(item.url.trim())}
          toPayload={(media) => ({ media })}
          save={save} done={done}
          render={(item, update) => (
            <>
              <div className="pv-form-row">
                <SelectField label="Type" options={MEDIA_OPTIONS} value={item.type} onChange={(type) => update({ type })} />
                <InputField label="Category" optional value={item.category ?? ''} onChange={(event) => update({ category: event.target.value || null })} />
              </div>
              {/* Images are uploaded; a video stays a link, since there is no video
                  upload kind and the slide does not project videos. */}
              {item.type === 'image' ? (
                <ImageField label="Image" kind="galleryImage" shape="wide" value={item.url || null} onChange={(url) => update({ url: url ?? '' })} />
              ) : (
                <InputField label="Video link" type="url" placeholder="https://…" value={item.url} onChange={(event) => update({ url: event.target.value })} />
              )}
              <InputField label="Caption" optional value={item.caption ?? ''} onChange={(event) => update({ caption: event.target.value || null })} />
            </>
          )}
        />
      )}
    />
  );
}
