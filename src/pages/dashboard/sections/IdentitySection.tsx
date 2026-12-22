import { useRef, useState, type ChangeEvent } from 'react';
import type { EntityType, UpdateIdentityDto } from '@typings/profileApi';
import type { AssetKind } from '@typings/assetApi';
import { InputField, SelectField, SettingRow, SettingsGroup, TextareaField } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { IDENTITY_WORDING, limitNote } from '@app/lib/profile/identityWording';
import { ENTITY_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { useDashboard } from '../lib/context';
import { sectionsFor } from '../lib/knowledgeSections';


const ENTITY_OPTIONS = toOptions(ENTITY_TYPE_LABELS);

type TextKey = 'tagline' | 'bio' | 'about' | 'location' | 'foundedOrBorn' | 'industry' | 'availability';

/**
 * What is in the box while it has focus is what was typed, not what came back:
 * a server that trims would otherwise eat the space before the next word.
 */
function useTypedText(saved: string, send: (text: string) => void) {
  const [typed, setTyped] = useState<string | null>(null);
  return {
    value: typed ?? saved,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setTyped(event.target.value);
      send(event.target.value);
    },
    onBlur: () => setTyped(null),
  };
}

function TextRow({ field, label, description, placeholder, maxLength, rows }: {
  field: TextKey;
  label: string;
  description: string;
  placeholder?: string;
  maxLength?: number;
  /** Makes it a long text, on the full width. */
  rows?: number;
}) {
  const { profile, save } = useDashboard();
  const text = useTypedText(profile.identity[field] ?? '', (next) =>
    save({ identity: { [field]: next.trim() ? next : null } }));
  const props = { ...text, label, hideLabel: true, placeholder, maxLength, hint: limitNote(text.value, maxLength) };

  return (
    <SettingRow label={label} description={description} stacked={Boolean(rows)}>
      {rows ? <TextareaField {...props} rows={rows} /> : <InputField {...props} />}
    </SettingRow>
  );
}

/** The one required field: blank is never sent, and leaving it blank puts the old name back. */
function NameRow({ label }: { label: string }) {
  const { profile, save } = useDashboard();
  const saved = profile.identity.name;
  const before = useRef(saved);
  const [restored, setRestored] = useState(false);
  const text = useTypedText(saved, (name) => { if (name.trim()) save({ identity: { name } }); });
  const blank = !text.value.trim();

  return (
    <SettingRow label={label} description="Your agent calls you this, and it heads your page.">
      <InputField
        label={label}
        hideLabel
        required
        {...text}
        onFocus={() => { before.current = saved; }}
        onChange={(event) => { setRestored(false); text.onChange(event); }}
        onBlur={() => {
          text.onBlur();
          if (!blank) return;
          // Deleting letter by letter saves the stubs on the way; undo that too.
          if (saved !== before.current) save({ identity: { name: before.current } });
          setRestored(true);
        }}
        error={blank ? `A name is required. Leave this empty and “${before.current}” is put back.` : null}
        hint={restored ? `Put back “${saved}”, because a name is required.` : undefined}
      />
    </SettingRow>
  );
}

function TypeRow() {
  const { profile, saveWithUndo } = useDashboard();
  const current = profile.identity.entityType;

  const change = (entityType: EntityType) => {
    const next = { ...profile, identity: { ...profile.identity, entityType } };
    const hadTeam = sectionsFor(profile).includes('team');
    const hasTeam = sectionsFor(next).includes('team');
    const team = hadTeam === hasTeam ? '' : ` Team page ${hasTeam ? 'added' : 'removed'}.`;
    const { article, noun } = entityCopy(entityType);
    saveWithUndo(
      `Now ${article} ${noun} profile.${team} Nothing was deleted.`,
      { identity: { entityType } },
      { identity: { entityType: current } },
    );
  };

  return (
    <SettingRow
      label="This profile is for"
      description="Renames pages such as Experience and Work, and decides whether there is a Team page. Nothing you saved is deleted."
    >
      <SelectField label="This profile is for" hideLabel options={ENTITY_OPTIONS} value={current} onChange={change} />
    </SettingRow>
  );
}

function ImageRow({ field, kind, label, description, shape }: {
  field: 'primaryImage' | 'coverImage';
  kind: AssetKind;
  label: string;
  description: string;
  shape?: 'wide';
}) {
  const { profile, save, saveWithUndo } = useDashboard();
  const box = useRef<HTMLDivElement>(null);
  const previous = profile.identity[field];

  const change = (url: string | null) => {
    const edit: UpdateIdentityDto = { [field]: url };
    // An old `/uploads/…` path is refused if sent back, so it cannot be offered as Undo.
    if (previous && /^https?:/.test(previous)) {
      saveWithUndo(`${label} ${url ? 'replaced' : 'removed'}`, { identity: edit }, { identity: { [field]: previous } });
    } else {
      save({ identity: edit });
    }
    // The Remove button goes away with the image; keep the keyboard here.
    if (!url) box.current?.querySelector('button')?.focus();
  };

  return (
    <SettingRow label={label} description={description}>
      <div ref={box} role="group" aria-label={label}>
        <ImageField label={label} hideLabel kind={kind} shape={shape} value={previous} onChange={change} />
      </div>
    </SettingRow>
  );
}

/** Who the agent speaks for. Every change saves as it is made. */
export function IdentitySection() {
  const { profile } = useDashboard();
  const { entityType } = profile.identity;
  const wording = IDENTITY_WORDING[entityType];

  return (
    <div className="pv-stack">
      <SettingsGroup title="Basics">
        <NameRow label={wording.name} />
        <TypeRow />
        <TextRow field="tagline" label="Tagline" maxLength={120} description="One line under your name. Your agent introduces you with it." />
        <ImageRow field="primaryImage" kind="profileImage" label="Photo or logo" description="Shown on your page and your intro slide." />
      </SettingsGroup>

      <SettingsGroup title="What your agent says about you">
        <TextRow field="bio" label="Short bio" maxLength={500} rows={3} description="Shown on your page and intro slide. Your agent draws on it while About is empty." />
        <TextRow field="about" label="About" maxLength={2000} rows={6} description="The longer story. Your agent knows it from the start of a call." />
      </SettingsGroup>

      <SettingsGroup title="Details" description="Facts visitors can read. Put anything your agent must be able to say in About too.">
        <TextRow field="location" label="Location" placeholder="Berlin, DE" description="Shown on your page and intro slide." />
        <TextRow field="foundedOrBorn" label={wording.since} placeholder="2019" description="Shown on your intro slide." />
        <TextRow field="industry" label="Industry" placeholder="Fintech" description="Shown on your page and intro slide." />
        <TextRow field="availability" label="Availability" placeholder={wording.availabilityExample} description="Highlighted on your page and intro slide." />
        <ImageRow field="coverImage" kind="coverImage" shape="wide" label="Cover image" description="The banner across the top of your page." />
      </SettingsGroup>
    </div>
  );
}
