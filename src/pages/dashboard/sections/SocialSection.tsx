import { useRef, useState, type InputHTMLAttributes } from 'react';
import { Icon, InputField, SettingRow, SettingsGroup } from '@shared-components/ui';
import { SocialLinkFields } from '@shared-components/profile-fields/SocialLinkFields';
import { emptySocialLink, type SocialLink } from '@app/lib/profile/entryFactories';
import { platformLabel } from '@app/lib/profile/options';
import { emailProblem, normaliseUrl, socialLinkProblems, urlProblem } from '@app/lib/profile/validation';
import { CollectionEditor } from '../components/CollectionEditor';
import { useDirtyReporter } from '../hooks/useDirtyReporter';
import { useDashboard } from '../lib/context';
import { EntryImage } from './ProofParts';


/** Links carry no server key; the list editor only asks that there may be one. */
type ListedLink = SocialLink & { key?: string };

interface ContactRowProps extends Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'autoComplete' | 'placeholder'> {
  field: 'email' | 'phone' | 'calendarUrl';
  label: string;
  description: string;
  problemOf?: (value: string) => string | null;
  /** How what was typed is sent, and shown once the field is left. */
  clean?: (value: string) => string;
}

/**
 * One way to get in touch. A valid value saves as it is typed; an invalid one
 * stays in the box, says why, and leaves the saved value as it was.
 */
function ContactRow({ field, label, description, problemOf = () => null, clean = (value) => value.trim(), ...input }: ContactRowProps) {
  const { profile, save } = useDashboard();
  const saved = profile.social[field];
  const before = useRef(saved);
  const [typed, setTyped] = useState<string | null>(null);
  const [left, setLeft] = useState(false);
  const problem = typed === null ? null : problemOf(clean(typed));
  useDirtyReporter(label, problem !== null);

  const send = (value: string | null) => save({ social: { [field]: value } });

  return (
    <SettingRow label={label} description={description}>
      <InputField
        {...input}
        label={label}
        hideLabel
        value={typed ?? saved ?? ''}
        error={left && problem ? `${problem}. Not saved${saved ? `: still ${saved}` : ' yet'}.` : null}
        onFocus={() => { before.current = saved; }}
        onChange={(event) => {
          const text = event.target.value;
          setTyped(text);
          setLeft(false);
          if (!problemOf(clean(text))) send(clean(text) || null);
        }}
        onBlur={() => {
          if (typed === null) return;
          if (!problem) {
            setTyped(null);
            return;
          }
          // Deleting letter by letter can save a stub on the way; undo that.
          if (saved !== before.current) send(before.current);
          setTyped(clean(typed));
          setLeft(true);
        }}
      />
    </SettingRow>
  );
}

function Links() {
  const { profile, save, saveWithUndo } = useDashboard();

  return (
    <CollectionEditor<ListedLink>
      title="Links"
      description="Visitors see these as buttons on your page, and your agent shows them when asked how to get in touch."
      noun="link"
      addLabel="Add link"
      empty={{ title: 'No links yet', reason: 'Add your website, GitHub or LinkedIn so visitors can find you elsewhere.' }}
      items={profile.social.links}
      nameOf={(link) => link.label || platformLabel(link.platform)}
      layout="rows"
      renderEntry={(link) => (
        <>
          <EntryImage src={null} shape="thumb" fallback={<Icon name="link" />} />
          <span className="pv-entry-main">
            <span className="pv-entry-name">{link.label || platformLabel(link.platform)}</span>
            <span className="pv-entry-text">{link.url}</span>
          </span>
        </>
      )}
      makeEmpty={emptySocialLink}
      problemsOf={socialLinkProblems}
      renderFields={({ value, update, problems }) => (
        <>
          <SocialLinkFields value={value} update={update} problems={problems} />
          <InputField
            label="Button text"
            optional
            hint="Leave empty to use the platform."
            value={value.label ?? ''}
            onChange={(event) => update({ label: event.target.value || null })}
          />
        </>
      )}
      onChange={(links) => save({ social: { links } })}
      onChangeWithUndo={(message, links, previous) => saveWithUndo(message, { social: { links } }, { social: { links: previous } })}
    />
  );
}

/** Where a visitor goes next. Every change saves as it is made. */
export function SocialSection() {
  return (
    <div className="pv-stack">
      <SettingsGroup title="Direct contact">
        <ContactRow
          field="email"
          label="Email"
          description="Private: not shown on your page, and your agent doesn’t give it out."
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          problemOf={emailProblem}
        />
        <ContactRow
          field="phone"
          label="Phone"
          description="Private too. Include the country code."
          type="tel"
          autoComplete="tel"
        />
        <ContactRow
          field="calendarUrl"
          label="Booking link"
          description="Public: a “Book a call” button on your page. Your agent offers it to visitors."
          type="url"
          inputMode="url"
          placeholder="https://cal.com/you"
          problemOf={urlProblem}
          clean={normaliseUrl}
        />
      </SettingsGroup>
      <Links />
    </div>
  );
}
