import { useRef, useState, type ChangeEvent } from 'react';
import type { EntityType, UpdateIdentityDto } from '@typings/profileApi';
import type { AssetKind } from '@typings/assetApi';
import { InputField, Panel, SelectField, TextareaField } from '@shared-components/ui';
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

function TextLine({ field, label, note, placeholder, maxLength, rows }: {
  field: TextKey;
  label: string;
  /** Where it ends up. */
  note?: string;
  placeholder?: string;
  maxLength?: number;
  /** Makes it a long text. */
  rows?: number;
}) {
  const { profile, save } = useDashboard();
  const text = useTypedText(profile.identity[field] ?? '', (next) =>
    save({ identity: { [field]: next.trim() ? next : null } }));
  const props = { ...text, label, placeholder, maxLength, hint: limitNote(text.value, maxLength) ?? note };

  return rows ? <TextareaField {...props} rows={rows} /> : <InputField {...props} />;
}

/** The one required field: blank is never sent, and leaving it blank puts the old name back. */
function NameLine({ label }: { label: string }) {
  const { profile, save } = useDashboard();
  const saved = profile.identity.name;
  const before = useRef(saved);
  const [restored, setRestored] = useState(false);
  const text = useTypedText(saved, (name) => { if (name.trim()) save({ identity: { name } }); });
  const blank = !text.value.trim();

  return (
    <InputField
      className="pv-id-name"
      label={label}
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
  );
}

function TypeLine() {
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
    <SelectField
      label="This profile is for"
      hint="Changes what your pages are called. Nothing is deleted."
      options={ENTITY_OPTIONS}
      value={current}
      onChange={change}
    />
  );
}

function ImageLine({ field, kind, label, shape }: {
  field: 'primaryImage' | 'coverImage';
  kind: AssetKind;
  label: string;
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
    <div ref={box} role="group" aria-label={label} className={shape ? 'pv-id-cover' : 'pv-id-photo'}>
      <ImageField label={label} hideLabel kind={kind} shape={shape} value={previous} onChange={change} />
    </div>
  );
}

/** Who the agent speaks for, laid out like the page it heads. Every change saves as it is made. */
export function IdentitySection() {
  const { profile } = useDashboard();
  const { entityType } = profile.identity;
  const wording = IDENTITY_WORDING[entityType];

  return (
    <div className="pv-stack">
      <Panel as="section" padded={false} className="pv-id" aria-label="Basics">
        <ImageLine field="coverImage" kind="coverImage" shape="wide" label="Cover image" />
        <div className="pv-id-head">
          <ImageLine field="primaryImage" kind="profileImage" label="Photo or logo" />
          <div className="pv-id-lines">
            <NameLine label={wording.name} />
            <TextLine field="tagline" label="In one line" maxLength={120} placeholder={entityType === 'individual' ? 'What you do, and for whom' : 'What it does, and for whom'} />
          </div>
        </div>
        <div className="pv-id-facts">
          <TypeLine />
          <TextLine field="location" label="Location" placeholder="Berlin, DE" />
          <TextLine field="foundedOrBorn" label={wording.since} placeholder="2019" />
          <TextLine field="industry" label="Industry" placeholder="Fintech" />
          <TextLine field="availability" label="Availability" placeholder={wording.availabilityExample} />
        </div>
      </Panel>

      <Panel as="section" className="pv-id-story" aria-label="Story">
        <TextLine field="bio" label="Short bio" maxLength={500} rows={8} note="Two or three sentences. Visitors read it, and your agent introduces you with it." />
        <TextLine field="about" label="About, the longer story" maxLength={2000} rows={8} note="Your agent knows this from the start of a call. Put anything it must be able to say here." />
      </Panel>
    </div>
  );
}
