import { Chip } from '@shared-components/ui';
import type { WorkStageSlidePayload } from '@typings/slides';
import { WORK_STATUS_LABELS, isOngoing } from '@app/lib/profile/options';
import { beatsFor, staggerSequence } from '../../lib/composition';
import { ArcProgress, DateRange, Eyebrow, Highlights, Rise } from '../parts';

const MAX_HIGHLIGHTS = 5;

/**
 * One part of a work's story (plan Appendix C). The agent walks these one per
 * turn, so the figure is the walk itself: the arc fills from the previous part
 * to this one while the label rises. Behind the type, the position is set as a
 * large mono numeral — the one thing a visitor glancing up should read.
 */
export function WorkStageSlide({ payload }: { payload: WorkStageSlidePayload }) {
  const next = staggerSequence();

  return (
    <div className="pv-slide pv-work-stage">
      <span className="pv-work-stage-numeral pv-mono pv-tabular" aria-hidden="true">
        {payload.position}/{payload.total}
      </span>

      <div className="pv-slide-copy">
        <Rise i={next()}><Eyebrow>{payload.workName} · part {payload.position} of {payload.total}</Eyebrow></Rise>
        <Rise i={next()}><h2 className="pv-display">{payload.label}</h2></Rise>
      </div>

      <Rise i={next()}><ArcProgress position={payload.position} total={payload.total} /></Rise>

      <Rise i={next()} className="pv-slide-links">
        <DateRange date={payload.date} endDate={payload.endDate} ongoing={isOngoing(payload.status)} />
        <Chip>{WORK_STATUS_LABELS[payload.status]}</Chip>
      </Rise>

      <Highlights
        items={payload.highlights}
        max={MAX_HIGHLIGHTS}
        i={next(beatsFor(payload.highlights.length, MAX_HIGHLIGHTS))}
      />
    </div>
  );
}
