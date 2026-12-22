import type { TeamMemberEntryDto } from '@typings/profileApi';
import { InputField, TextareaField } from '@shared-components/ui';
import { ImageField } from '@shared-components/forms/ImageField';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { UrlField } from '@shared-components/forms/UrlField';
import { entityCopy, sectionLabel } from '@app/lib/profile/entityCopy';
import { emptyTeamMember } from '@app/lib/profile/entryFactories';
import { platformLabel, SOCIAL_PLATFORMS } from '@app/lib/profile/options';
import { initialsOf } from '@app/lib/format';
import { teamProblems } from '@app/lib/profile/validation';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';
import { EntryImage, EnumField } from './ProofParts';

const PLATFORM_LABELS: Record<string, string> = Object.fromEntries(SOCIAL_PLATFORMS.map((platform) => [platform, platformLabel(platform)]));

function TeamFields({ value, update, problems }: EntryFieldsProps<TeamMemberEntryDto>) {
  return (
    <>
      <div className="pv-form-row">
        <InputField label="Name" value={value.name} error={problems.name} onChange={(event) => update({ name: event.target.value })} />
        <InputField label="Role" value={value.role} error={problems.role} onChange={(event) => update({ role: event.target.value })} />
      </div>
      <TextareaField label="Bio" optional rows={4} hint="What they do here and what they know best." value={value.bio ?? ''} onChange={(event) => update({ bio: event.target.value || null })} />
      <ImageField label="Photo" optional kind="profileImage" value={value.avatarUrl} onChange={(avatarUrl) => update({ avatarUrl })} />
      <div className="pv-field-chrome">
        <span className="pv-label">Links <span className="pv-label-optional">optional</span></span>
        <RepeatableList
          items={value.links}
          onChange={(links) => update({ links })}
          makeEmpty={() => ({ platform: 'linkedin', url: '' })}
          addLabel="Add link"
          itemNoun="link"
          renderItem={(link, updateLink) => (
            <div className="pv-form-row">
              <EnumField label="Platform" labels={PLATFORM_LABELS} value={link.platform} onChange={(platform) => updateLink({ platform })} />
              <UrlField label="Link" value={link.url} error={problems.links && !link.url.trim() ? 'Add the link' : undefined} onChange={(url) => updateLink({ url: url ?? '' })} />
            </div>
          )}
        />
      </div>
    </>
  );
}

function TeamEntry({ entry }: { entry: TeamMemberEntryDto }) {
  return (
    <>
      <span className="pv-entry-person">
        <EntryImage src={entry.avatarUrl} shape="face" fallback={initialsOf(entry.name)} />
        <span>
          <span className="pv-entry-name">{entry.name}</span>
          <span className="pv-entry-meta">{entry.role}</span>
        </span>
      </span>
      {entry.bio ? <span className="pv-entry-text">{entry.bio}</span> : null}
    </>
  );
}

/** The people behind a company or organization. */
export function TeamSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const { entityType } = profile.identity;

  return (
    <CollectionEditor
      title={sectionLabel('team', entityType)}
      description="People your agent may introduce."
      noun="team member"
      addLabel="Add team member"
      empty={{ title: 'No team members yet', reason: `When a visitor asks who is behind your ${entityCopy(entityType).noun} or who to talk to, your agent can name them and their role.` }}
      items={profile.team}
      nameOf={(entry) => entry.name}
      layout="cards"
      renderEntry={(entry) => <TeamEntry entry={entry} />}
      makeEmpty={emptyTeamMember}
      problemsOf={teamProblems}
      renderFields={(fields) => <TeamFields {...fields} />}
      onChange={(team) => save({ team })}
      onChangeWithUndo={(message, team, previous) => saveWithUndo(message, { team }, { team: previous })}
    />
  );
}
