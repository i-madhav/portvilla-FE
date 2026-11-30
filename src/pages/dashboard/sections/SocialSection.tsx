import { useState } from 'react';
import type { SocialDto } from '@typings/profileApi';
import { InputField, SelectField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptySocialLink, type SocialLink } from '@app/lib/profile/entryFactories';
import { SOCIAL_PLATFORMS, titleCase } from '@app/lib/profile/options';
import { orNull } from '@app/lib/ui/formHelpers';
import { EditableSection } from '../components/EditableSection';
import { EditActions } from '../components/EditActions';
import { KeyValue, KeyValueList } from '../components/KeyValue';
import { useSectionForm } from '../hooks/useSectionForm';
import type { SectionProps } from './types';

const PLATFORM_OPTIONS = SOCIAL_PLATFORMS.map((platform) => ({ value: platform, label: titleCase(platform) }));

export function SocialSection({ profile, save }: SectionProps) {
  const social = profile.social;

  return (
    <EditableSection
      title="Contact & links"
      description="Where a convinced visitor goes next."
      view={
        // Every row shows whether or not it holds a value — the roster is the
        // point. A blank contact section used to collapse to one line of prose
        // that named none of the things it could hold.
        <KeyValueList>
          {social.links.length === 0 ? (
            <KeyValue label="Links" value={null} />
          ) : (
            social.links.map((link, index) => (
              <KeyValue
                key={index}
                label={link.label || titleCase(link.platform)}
                value={<a className="pv-link" href={link.url} target="_blank" rel="noopener noreferrer">{link.url}</a>}
              />
            ))
          )}
          <KeyValue label="Email" value={social.email} />
          <KeyValue label="Phone" value={social.phone} />
          <KeyValue label="Scheduling" value={social.calendarUrl} />
        </KeyValueList>
      }
      edit={({ done }) => <SocialEdit initial={social} save={save} done={done} />}
    />
  );
}

function SocialEdit({ initial, save, done }: { initial: SocialDto; save: SectionProps['save']; done: () => void }) {
  const [links, setLinks] = useState<SocialLink[]>(initial.links);
  const [email, setEmail] = useState(initial.email ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [calendarUrl, setCalendarUrl] = useState(initial.calendarUrl ?? '');
  const form = useSectionForm(save, done);

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => ({
        social: {
          links: links.filter((link) => link.platform.trim() && link.url.trim()),
          email: orNull(email),
          phone: orNull(phone),
          calendarUrl: orNull(calendarUrl),
        },
      }))}
    >
      <div className="pv-form-row">
        <InputField label="Email" optional type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <InputField label="Phone" optional type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </div>
      <InputField label="Scheduling link" optional type="url" placeholder="https://cal.com/you" value={calendarUrl} onChange={(event) => setCalendarUrl(event.target.value)} />

      <div className="pv-field-chrome">
        <span className="pv-label">Profiles &amp; links</span>
        <RepeatableList
          items={links}
          onChange={setLinks}
          makeEmpty={emptySocialLink}
          addLabel="Add a link"
          itemNoun="link"
          emptyHint="GitHub, LinkedIn, your site — wherever your work already lives."
          renderItem={(item, update) => (
            <div className="pv-form-row">
              <SelectField label="Platform" options={PLATFORM_OPTIONS} value={item.platform as (typeof SOCIAL_PLATFORMS)[number]} onChange={(platform) => update({ platform })} />
              <InputField label="URL" type="url" placeholder="https://…" value={item.url} onChange={(event) => update({ url: event.target.value })} />
              <InputField label="Display label" optional value={item.label ?? ''} onChange={(event) => update({ label: event.target.value || null })} />
            </div>
          )}
        />
      </div>

      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}
