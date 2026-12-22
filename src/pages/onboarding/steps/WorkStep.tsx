import type { EntityType } from '@typings/profileApi';
import { Notice } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { UrlField } from '@shared-components/forms/UrlField';
import { WorkFields } from '@shared-components/profile-fields/WorkFields';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { emptyWork } from '@app/lib/profile/entryFactories';
import { workTypesFor } from '@app/lib/profile/options';
import { workProblems } from '@app/lib/profile/validation';
import { formatMonth } from '@app/lib/format';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';

const WORDS: Record<EntityType, { one: string; many: string; asked: string }> = {
  individual: { one: 'project', many: 'projects', asked: 'projects or pieces of work' },
  company: { one: 'entry', many: 'entries', asked: 'products or case studies' },
  product: { one: 'story', many: 'stories', asked: 'stories or use cases' },
  organization: { one: 'entry', many: 'entries', asked: 'projects or initiatives' },
};

/** The few pieces of work the agent should be able to talk about in depth. */
export function WorkStep({ flow }: StepProps) {
  const { data, patch } = flow;
  const { entityType } = data.identity;
  const individual = entityType === 'individual';
  const copy = entityCopy(entityType);
  const words = WORDS[entityType];
  const types = workTypesFor(entityType);
  // A date is required to save, and reading a résumé never yields one.
  const fromResume = (data.fromResume?.works ?? 0) > 0 && data.works.length > 0;
  const undated = data.works.filter((work) => !work.date).length;

  return (
    <StepForm flow={flow}>
      <StepHeader
        title={individual ? 'Your work' : copy.works}
        subtitle={`Add the two or three ${words.asked} you most want your agent to talk about.`}
      />

      {fromResume ? (
        <Notice>
          {undated > 0
            ? `We couldn’t read dates from your résumé. ${undated} ${undated === 1 ? `${words.one} still needs` : `${words.many} still need`} one: add it, or remove the ${words.one}.`
            : 'Check what we read from your résumé, and remove what isn’t right.'}
        </Notice>
      ) : null}

      <RepeatableList
        items={data.works}
        onChange={(works) => patch({ works })}
        makeEmpty={() => emptyWork(entityType)}
        addLabel={copy.addWork}
        itemNoun={words.one}
        emptyHint="Nothing here yet. Even one gives your agent something real to talk about."
        summary={(work) => ({
          title: work.name,
          meta: [types.find((type) => type.value === work.type)?.label, work.date && formatMonth(work.date)].filter(Boolean).join(' · '),
        })}
        showProblems={flow.problem !== null}
        problemOf={(work) => Object.values(workProblems(work))[0] ?? null}
        renderItem={(work, update) => {
          const problems = flow.problem ? workProblems(work) : {};
          return (
            <>
              <WorkFields value={work} update={update} problems={problems} entityType={entityType} />
              {/* A résumé can fill this in, and a bad link there needs a field to be fixed in. */}
              {individual || work.repoUrl ? (
                <UrlField label="Code link" optional value={work.repoUrl} error={problems.repoUrl} onChange={(repoUrl) => update({ repoUrl })} />
              ) : null}
            </>
          );
        }}
      />

      <p className="pv-small">You can add screenshots and step-by-step stories later from your dashboard.</p>

      <StepActions flow={flow} allowFinish />
    </StepForm>
  );
}
