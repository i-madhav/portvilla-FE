import { useId } from 'react';
import { MAX_STAGES_PER_WORK, STAGE_SUMMARY_MAX_LENGTH } from '@typings/profileApi';
import type { StageEntryDto } from '@typings/profileApi';
import { InputField, SelectField, TextareaField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { emptyStage } from '@app/lib/profile/entryFactories';
import { WORK_STATUS_LABELS, toOptions } from '@app/lib/profile/options';

const STATUS_OPTIONS = toOptions(WORK_STATUS_LABELS);

/**
 * The arc of one work: how it started, what happened next, where it is now.
 *
 * **Order is the only ordering** — the agent walks stages in the order stored
 * here, one per turn, so the move controls are the feature rather than a
 * convenience. Stages are optional; a work with none is simply described.
 */
export function StagesEditor({ stages, onChange, workLabel }: {
  stages: StageEntryDto[];
  onChange: (next: StageEntryDto[]) => void;
  workLabel: string;
}) {
  const atLimit = stages.length >= MAX_STAGES_PER_WORK;

  return (
    <div className="pv-stages">
      <div className="pv-section-head-copy">
        <p className="pv-label">
          Story <span className="pv-label-optional">{stages.length === 0 ? 'optional' : `${stages.length} part${stages.length === 1 ? '' : 's'}`}</span>
        </p>
        <p className="pv-small">
          Your agent tells this one part per turn, pausing for the visitor between them. Leave it
          empty and it simply describes the work.{atLimit ? ` Maximum ${MAX_STAGES_PER_WORK} parts.` : ''}
        </p>
      </div>

      <RepeatableList
        items={stages}
        onChange={onChange}
        makeEmpty={emptyStage}
        addLabel={stages.length === 0 ? 'Add the first part' : 'Add a part'}
        itemNoun="part"
        maxItems={MAX_STAGES_PER_WORK}
        reorderable
        renderItem={(stage, update, index) => (
          <>
            <div className="pv-form-row">
              <InputField label={`Part ${index + 1}`} placeholder="Private beta" value={stage.label} onChange={(event) => update({ label: event.target.value })} aria-label={`${workLabel} part ${index + 1} label`} />
              <SelectField label="Status" options={STATUS_OPTIONS} value={stage.status} onChange={(status) => update({ status })} />
            </div>
            <SpokenSummary value={stage.summary} onChange={(summary) => update({ summary })} ariaLabel={`${workLabel} part ${index + 1} spoken line`} />
            <TextareaField label="If they ask for more" optional rows={2} placeholder="The fuller story — only said when a visitor asks to go deeper." value={stage.detail ?? ''} onChange={(event) => update({ detail: event.target.value || null })} />
            <div className="pv-form-row">
              <InputField label="From" optional placeholder="2025-03" value={stage.date ?? ''} onChange={(event) => update({ date: event.target.value || null })} />
              <InputField label="To" optional placeholder="2025-06" hint="Blank for ongoing" value={stage.endDate ?? ''} onChange={(event) => update({ endDate: event.target.value || null })} />
            </div>
          </>
        )}
      />
    </div>
  );
}

/**
 * The spoken line, with its length surfaced as breath rather than characters.
 * This is the one field in the dashboard that is *heard* rather than read, so
 * the counter says what it will sound like.
 */
function SpokenSummary({ value, onChange, ariaLabel }: {
  value: string;
  onChange: (next: string) => void;
  ariaLabel: string;
}) {
  const remaining = STAGE_SUMMARY_MAX_LENGTH - value.length;
  const over = remaining < 0;
  const countId = useId();

  return (
    <div className="pv-field-chrome">
      <div className="pv-spoken">
        <span className="pv-label">Said out loud</span>
        <span className="pv-spoken-count" data-over={over ? 'true' : 'false'} id={countId} aria-live="polite">
          {over ? `${-remaining} too many to say` : `${remaining} left`}
        </span>
      </div>
      <textarea
        className="pv-field"
        aria-label={ariaLabel}
        aria-describedby={countId}
        aria-invalid={over || undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={2}
        placeholder="Fifty teams, invite only."
      />
      <p className="pv-field-hint">
        One breath — about {STAGE_SUMMARY_MAX_LENGTH} characters, roughly ten seconds of speech.
        Longer than that and the visitor is listening to a monologue.
      </p>
    </div>
  );
}
