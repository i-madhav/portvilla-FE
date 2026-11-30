import { useState } from 'react';
import type { SocialDto } from '@typings/profileApi';
import { InputField, SelectField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptySocialLink, type SocialLink } from '@app/lib/profile/entryFactories';
import { SOCIAL_PLATFORMS, titleCase } from '@app/lib/profile/options';
import { orNull } from '@app/lib/ui/formHelpers';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';

interface ContactStepProps {
  initial: SocialDto;
  onSubmit: (social: SocialDto) => void;
  busy: boolean;
}

const PLATFORM_OPTIONS = SOCIAL_PLATFORMS.map((platform) => ({ value: platform, label: titleCase(platform) }));

export function ContactStep({ initial, onSubmit, busy }: ContactStepProps) {
  const [links, setLinks] = useState<SocialLink[]>(initial.links);
  const [email, setEmail] = useState(initial.email ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [calendarUrl, setCalendarUrl] = useState(initial.calendarUrl ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      links: links.filter((l) => l.url.trim()),
      email: orNull(email),
      phone: orNull(phone),
      calendarUrl: orNull(calendarUrl),
    });
  };

  return (
    <form className="pv-step-form" onSubmit={handleSubmit}>
      <StepHeader
        title="How should people reach you?"
        subtitle="Last one. Your agent points visitors here when they want to talk to the real you."
      />

      <InputField id="pv-email" label="Email" optional type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />

      <div className="pv-form-row">
        <InputField id="pv-phone" label="Phone" optional type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+49 …" />
        <InputField id="pv-calendar" label="Booking link" optional type="url" value={calendarUrl} onChange={(e) => setCalendarUrl(e.target.value)} placeholder="https://cal.com/you" />
      </div>

      <div className="pv-field-chrome">
        <span className="pv-label">Profiles &amp; links</span>
        <RepeatableList
          items={links}
          onChange={setLinks}
          makeEmpty={emptySocialLink}
          addLabel="Add a link"
          itemNoun="link"
          emptyHint="GitHub, LinkedIn, your site — wherever your work already lives."
          renderItem={(item, update, index) => (
            <div className="pv-form-row">
              <SelectField id={`pv-link-platform-${index}`} label="Platform" options={PLATFORM_OPTIONS} value={item.platform as (typeof SOCIAL_PLATFORMS)[number]} onChange={(platform) => update({ platform })} />
              <InputField id={`pv-link-url-${index}`} label="URL" type="url" value={item.url} onChange={(e) => update({ url: e.target.value })} placeholder="https://…" />
            </div>
          )}
        />
      </div>

      <StepActions continueLabel="Finish setup" busy={busy} />
    </form>
  );
}
