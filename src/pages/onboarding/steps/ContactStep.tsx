import { useId, useRef, useState } from 'react';
import type { SocialDto } from '@typings/profileApi';
import { InputField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { UrlField } from '@shared-components/forms/UrlField';
import { SocialLinkFields } from '@shared-components/profile-fields/SocialLinkFields';
import { emptySocialLink, type SocialLink } from '@app/lib/profile/entryFactories';
import { emailProblem, normaliseUrl, socialLinkProblems } from '@app/lib/profile/validation';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';

const PLATFORM_HOSTS: Record<string, string> = {
  'github.com': 'github',
  'linkedin.com': 'linkedin',
  'x.com': 'x',
  'twitter.com': 'x',
  'dribbble.com': 'dribbble',
  'behance.net': 'behance',
  'youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'instagram.com': 'instagram',
};

function platformOf(url: string): string | undefined {
  try {
    const { hostname } = new URL(normaliseUrl(url));
    return Object.entries(PLATFORM_HOSTS).find(([host]) => hostname === host || hostname.endsWith(`.${host}`))?.[1];
  } catch {
    return undefined; // still being typed
  }
}

/** The last step: what the agent hands a visitor who wants the real person. */
export function ContactStep({ flow }: StepProps) {
  const { social } = flow.data;
  const linksLabel = useId();
  const [emailLeft, setEmailLeft] = useState(false);
  // Rows whose platform was picked by hand. Keyed by the row object, so removing and undoing keeps it.
  const picked = useRef(new WeakSet<SocialLink>());

  const change = (partial: Partial<SocialDto>) => flow.patch({ social: { ...social, ...partial } });

  /** A pasted link chooses its platform, unless the owner already has. */
  const changeLinks = (next: SocialLink[]) => {
    const edited = next.length === social.links.length;
    change({
      links: !edited ? next : next.map((link, index) => {
        const before = social.links[index];
        if (link === before) return link;
        if (link.platform !== before.platform || picked.current.has(before)) {
          picked.current.add(link);
          return link;
        }
        // Only the untouched default, or a platform that came from the old link, may change.
        const automatic = before.platform === emptySocialLink().platform || before.platform === platformOf(before.url);
        const platform = automatic ? platformOf(link.url) : undefined;
        return platform ? { ...link, platform } : link;
      }),
    });
  };

  // Enter submits without leaving the field, so links are completed here too.
  const submit = () => {
    change({
      calendarUrl: normaliseUrl(social.calendarUrl ?? '') || null,
      links: social.links.map((link) => ({ ...link, url: normaliseUrl(link.url) })),
    });
    void flow.next();
  };

  return (
    <StepForm flow={flow} onSubmit={submit}>
      <StepHeader
        title="How can visitors reach you?"
        subtitle="Visitors see your booking link and links as buttons, and your agent offers them. Email and phone stay private. Every field is optional."
      />

      <InputField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        hint="Private: only you see it."
        value={social.email ?? ''}
        error={emailLeft || flow.problem ? emailProblem(social.email) : null}
        onChange={(event) => change({ email: event.target.value || null })}
        onBlur={() => setEmailLeft(true)}
      />
      <UrlField
        label="Booking link"
        hint="A page where visitors can pick a time, such as Cal.com or Calendly."
        value={social.calendarUrl}
        onChange={(calendarUrl) => change({ calendarUrl: calendarUrl || null })}
      />
      <InputField
        label="Phone"
        type="tel"
        autoComplete="tel"
        hint="Private too. Include the country code."
        value={social.phone ?? ''}
        onChange={(event) => change({ phone: event.target.value || null })}
      />

      <div className="pv-field-chrome" role="group" aria-labelledby={linksLabel}>
        <span className="pv-label" id={linksLabel}>Profiles and links</span>
        <RepeatableList
          items={social.links}
          onChange={changeLinks}
          makeEmpty={emptySocialLink}
          addLabel="Add a link"
          itemNoun="link"
          emptyHint="Your website, GitHub, LinkedIn or anywhere else visitors can find you."
          renderItem={(link, update) => (
            <SocialLinkFields value={link} update={update} problems={flow.problem ? socialLinkProblems(link) : {}} />
          )}
        />
      </div>

      <StepActions flow={flow} label="Finish setup" />
    </StepForm>
  );
}
