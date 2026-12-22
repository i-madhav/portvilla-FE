import { MAX_STAGES_PER_WORK, STAGE_SUMMARY_MAX_LENGTH } from '@typings/profileApi';
import type { StageEntryDto } from '@typings/profileApi';
import { InputField, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptyStage } from '@app/lib/profile/entryFactories';
import { WORK_STATUS_LABELS, toOptions } from '@app/lib/profile/options';
import { formatMonth } from '@app/lib/format';

const STATUS_OPTIONS = toOptions(WORK_STATUS_LABELS);

function problemOf(stage: StageEntryDto): string | null {
  if (!stage.label.trim()) return 'Needs a name';
  if (!stage.summary.trim()) return 'Needs a spoken line';
  return stage.summary.length > STAGE_SUMMARY_MAX_LENGTH ? 'Spoken line is too long' : null;
}

function summaryOf(stage: StageEntryDto) {
  const from = stage.date ? formatMonth(stage.date) : null;
  return { title: stage.label, meta: [WORK_STATUS_LABELS[stage.status], from].filter(Boolean).join(' · ') };
}

/**
 * The arc of one work. Order is the only ordering: the agent tells the stages
 * as they are stored, one per turn.
 */
export function StagesEditor({ stages, onChange, showProblems }: {
  stages: StageEntryDto[];
  onChange: (next: StageEntryDto[]) => void;
  showProblems: boolean;
}) {
  return (
    <>
      <p className="pv-small">
        Your agent tells this one stage per turn, pausing for the visitor in between. With no stages it simply describes the work.
        {stages.length >= MAX_STAGES_PER_WORK ? ` ${MAX_STAGES_PER_WORK} stages is the most.` : ''}
      </p>
      <RepeatableList
        items={stages}
        onChange={onChange}
        makeEmpty={emptyStage}
        addLabel={stages.length === 0 ? 'Add the first stage' : 'Add a stage'}
        itemNoun="stage"
        maxItems={MAX_STAGES_PER_WORK}
        reorderable
        summary={summaryOf}
        problemOf={problemOf}
        showProblems={showProblems}
        renderItem={(stage, update) => {
          const over = stage.summary.length - STAGE_SUMMARY_MAX_LENGTH;
          return (
            <>
              <div className="pv-form-row">
                <InputField label="Stage name" placeholder="Private beta" value={stage.label} error={showProblems && !stage.label.trim() ? 'Add a name' : undefined} onChange={(event) => update({ label: event.target.value })} />
                <SelectField label="Status" options={STATUS_OPTIONS} value={stage.status} onChange={(status) => update({ status })} />
              </div>
              <TextareaField
                label="Said out loud"
                rows={3}
                placeholder="Fifty teams, invite only."
                hint={`${-over} characters left. One breath, about ten seconds of speech.`}
                error={over > 0 ? `${over} characters too long to say in one breath.` : showProblems && !stage.summary.trim() ? 'Add the line your agent says' : undefined}
                value={stage.summary}
                onChange={(event) => update({ summary: event.target.value })}
              />
              <TextareaField label="If they ask for more" optional rows={2} hint="Only said when a visitor asks to go deeper." value={stage.detail ?? ''} onChange={(event) => update({ detail: event.target.value || null })} />
              <div className="pv-form-row">
                <InputField label="From" type="month" optional value={stage.date ?? ''} onChange={(event) => update({ date: event.target.value || null })} />
                <InputField label="To" type="month" optional hint="Blank if ongoing" value={stage.endDate ?? ''} onChange={(event) => update({ endDate: event.target.value || null })} />
              </div>
            </>
          );
        }}
      />
    </>
  );
}
