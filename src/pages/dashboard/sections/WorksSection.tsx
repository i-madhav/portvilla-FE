import { useEffect, useState, type ReactNode } from 'react';
import type { EntityType, WorkEntryDto } from '@typings/profileApi';
import { CheckboxField, Icon, SelectField, Tag, TextareaField } from '@shared-components/ui';
import { TagsField } from '@shared-components/forms/TagsField';
import { ImageField } from '@shared-components/forms/ImageField';
import { UrlField } from '@shared-components/forms/UrlField';
import { WorkFields } from '@shared-components/profile-fields/WorkFields';
import { emptyWork } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { WORK_STATUS_LABELS, WORK_TYPE_LABELS, toOptions } from '@app/lib/profile/options';
import { workProblems } from '@app/lib/profile/validation';
import { formatMonth, initialsOf } from '@app/lib/format';
import { adoptKeys } from '../lib/autosave';
import { CollectionEditor, type EntryFieldsProps } from '../components/CollectionEditor';
import { useDashboard } from '../lib/context';
import { EntryImage } from './ProofParts';
import { ScreenshotsEditor } from './ScreenshotsEditor';
import { StagesEditor } from './StagesEditor';

const STATUS_OPTIONS = toOptions(WORK_STATUS_LABELS);

const WORDS: Record<EntityType, { noun: string; addLabel: string; description: string }> = {
  individual: { noun: 'project', addLabel: 'Add project', description: 'Projects and samples your agent can use as examples.' },
  company: { noun: 'product or case study', addLabel: 'Add product or case study', description: 'What you have built and who it helped.' },
  product: { noun: 'story', addLabel: 'Add story', description: 'Stories and use cases your agent can tell.' },
  organization: { noun: 'initiative', addLabel: 'Add initiative', description: 'Projects and initiatives your agent can use as examples.' },
};

const count = (total: number, one: string, many = `${one}s`) => (total ? `${total} ${total === 1 ? one : many}` : null);
const imageCount = (work: WorkEntryDto) => (work.coverImage ? 1 : 0) + work.screenshots.filter((shot) => shot.url).length;

function WorkEntry({ work }: { work: WorkEntryDto }) {
  const holds = [count(imageCount(work), 'image'), count(work.stages.length, 'stage')].filter(Boolean).join(' · ');
  return (
    <>
      <EntryImage src={work.coverImage ?? work.screenshots.find((shot) => shot.url)?.url ?? null} shape="cover" fallback={initialsOf(work.name)} />
      <span className="pv-entry-top">
        <span className="pv-entry-name">{work.name}</span>
        {work.featured ? <Tag tone="accent">Featured</Tag> : null}
      </span>
      <span className="pv-entry-text">{work.tagline || work.description || 'No description yet'}</span>
      {work.highlights[0] ? <span className="pv-entry-point"><Icon name="trending" size="sm" /><span>{work.highlights[0]}</span></span> : null}
      <span className="pv-entry-meta">{[WORK_TYPE_LABELS[work.type], work.date && formatMonth(work.date), holds].filter(Boolean).join(' · ')}</span>
    </>
  );
}

/** The work itself: the list, and a panel with the basics first and the rest folded away. */
export function WorksSection() {
  const { profile, save, saveWithUndo } = useDashboard();
  const entityType = profile.identity.entityType;
  const words = WORDS[entityType];

  return (
    <CollectionEditor
      title={entityCopy(entityType).works}
      description={words.description}
      noun={words.noun}
      addLabel={words.addLabel}
      empty={{ title: 'Nothing added yet', reason: 'Even one strong example gives your agent something specific to talk about.' }}
      items={profile.works}
      nameOf={(work) => work.name}
      layout="cards"
      renderEntry={(work) => <WorkEntry work={work} />}
      makeEmpty={() => emptyWork(entityType)}
      problemsOf={workProblems}
      renderFields={(fields) => <WorkForm {...fields} entityType={entityType} />}
      onChange={(works) => save({ works })}
      onChangeWithUndo={(message, works, previous) => saveWithUndo(message, { works }, { works: previous })}
    />
  );
}

type WorkFormProps = EntryFieldsProps<WorkEntryDto> & { entityType: EntityType };

function WorkForm({ value, update, problems, entityType }: WorkFormProps) {
  const { profile } = useDashboard();
  // Stages and screenshots typed just now have no key here until the next edit.
  // Take the server's before anything is reordered or removed: the editor
  // matches keys by position, which would give a moved row its neighbour's.
  const saved = profile.works.find((work) => (value.key ? work.key === value.key : work.name === value.name && work.date === value.date));
  const stages = adoptKeys(value.stages, saved?.stages);
  const screenshots = adoptKeys(value.screenshots, saved?.screenshots);
  const now = workProblems(value);
  const images = [value.coverImage ? 'cover' : null, count(value.screenshots.length, 'screenshot')].filter(Boolean).join(', ');
  const details = [
    value.repoUrl ? 'repository' : null,
    count(value.technologies.length, 'technology', 'technologies'),
    count(value.tags.length, 'tag'),
    count(value.highlights.length, 'highlight'),
  ].filter(Boolean).join(', ');

  return (
    <>
      <WorkFields value={value} update={update} problems={problems} entityType={entityType} />

      <Group title="Images" holds={now.screenshots ? 'needs attention' : images || 'none yet'} problem={problems.screenshots}>
        <ImageField label="Cover image" optional kind="workImage" shape="wide" value={value.coverImage} onChange={(coverImage) => update({ coverImage })} />
        <ScreenshotsEditor screenshots={screenshots} onChange={(screenshots) => update({ screenshots })} showProblems={Boolean(problems.screenshots)} />
      </Group>

      <Group title="Story, stage by stage" holds={now.stages ? 'needs attention' : count(value.stages.length, 'stage') ?? 'none yet'} problem={problems.stages}>
        <StagesEditor stages={stages} onChange={(stages) => update({ stages })} showProblems={Boolean(problems.stages)} />
      </Group>

      <Group title="Details" holds={now.repoUrl ? 'needs attention' : details || 'nothing added'} problem={problems.repoUrl}>
        <div className="pv-form-row">
          <SelectField label="Status" options={STATUS_OPTIONS} value={value.status} onChange={(status) => update({ status })} />
          <CheckboxField label="Featured" checked={value.featured} onChange={(event) => update({ featured: event.target.checked })} />
        </div>
        <UrlField label="Repository" optional placeholder="https://github.com/…" value={value.repoUrl} error={problems.repoUrl} onChange={(repoUrl) => update({ repoUrl })} />
        <TagsField label="Built with" values={value.technologies} onChange={(technologies) => update({ technologies })} />
        <TagsField label="Tags" values={value.tags} onChange={(tags) => update({ tags })} />
        <HighlightsField highlights={value.highlights} onChange={(highlights) => update({ highlights })} />
      </Group>
    </>
  );
}

/** A folded part of the form that says on its line how much it holds. */
function Group({ title, holds, problem, children }: { title: string; holds: string; problem?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (problem) setOpen(true); }, [problem]);

  // Hidden, not unmounted: folding must not cancel an upload.
  return (
    <details className="pv-work-group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="pv-focusable">
        <Icon name="chevron-down" size="sm" />
        <span className="pv-work-group-title">{title}</span>
        <span className="pv-work-group-holds">{holds}</span>
      </summary>
      <div className="pv-form">{children}</div>
    </details>
  );
}

/** One per line, because an outcome often has a comma in it. */
function HighlightsField({ highlights, onChange }: { highlights: string[]; onChange: (next: string[]) => void }) {
  // The box keeps its own text: trimming while typing would eat the new line.
  const [text, setText] = useState(highlights.join('\n'));
  return (
    <TextareaField
      label="Highlights"
      optional
      rows={3}
      hint="Short, concrete outcomes, one per line."
      placeholder={'Shipped in 6 weeks\n10k users in month one'}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(event.target.value.split('\n').map((line) => line.trim()).filter(Boolean));
      }}
    />
  );
}
