import { useState, type ReactNode } from 'react';
import { Button, Notice } from '@shared-components/ui';
import type { GeneratedSection, ProfileDataResponseDto, ProfileDraftResponseDto } from '@typings/profileApi';
import { publicProfileLabel } from '@app/lib/api';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { defaultAcceptedSections, summariseDraft, type DraftSectionSummary } from '@app/lib/profile/draft';
import { DeckPlayer } from './DeckPlayer';

export interface DraftReviewProps {
  result: ProfileDraftResponseDto;
  /** The saved profile the draft would change — for counts and the defaults. */
  profile: ProfileDataResponseDto;
  accepting: boolean;
  onAccept: (sections: GeneratedSection[]) => void;
  /** The host's other ways out: regenerate, fix by hand, discard. */
  secondaryActions: ReactNode;
}

function rowMeta({ drafted, saved, replaces, section }: DraftSectionSummary): string {
  const found = section === 'identity' || section === 'social'
    ? `${drafted} detail${drafted === 1 ? '' : 's'} drafted`
    : `${drafted} drafted`;
  if (saved === 0) return found;
  return replaces ? `${found} · replaces ${saved} saved` : `${found} · changes only those`;
}

/**
 * A generated draft, reviewed before anything is saved (plan §10): the deck
 * it would produce on the real player, one checkbox per section it filled,
 * what it found nothing for, and everything it left out and why.
 *
 * The ticks start on the sections the profile has nothing in yet, so a
 * regenerate never silently replaces what the owner wrote by hand. Accepting
 * is the host's `PATCH` — this component only collects the choice.
 */
export function DraftReview({ result, profile, accepting, onAccept, secondaryActions }: DraftReviewProps) {
  const entityType = profile.identity.entityType;
  const summaries = summariseDraft(result, profile);
  const [selected, setSelected] = useState<GeneratedSection[]>(() => defaultAcceptedSections(summaries));
  const [reviewing, setReviewing] = useState(result);

  // A fresh draft (Regenerate) starts from its own defaults. Adjusted during
  // render, React's pattern for state that follows a prop.
  if (reviewing !== result) {
    setReviewing(result);
    setSelected(defaultAcceptedSections(summaries));
  }

  const generated = summaries.filter((row) => row.status === 'generated' && row.drafted > 0);
  const empty = summaries.filter((row) => row.status === 'empty');
  const failed = summaries.filter((row) => row.status === 'failed');
  const label = (section: GeneratedSection) => sectionLabel(section, entityType);
  const names = (rows: DraftSectionSummary[]) => rows.map((row) => label(row.section)).join(', ');

  const toggle = (section: GeneratedSection) =>
    setSelected((current) => (current.includes(section) ? current.filter((s) => s !== section) : [...current, section]));

  const isPrivate = profile.visibility === 'private';

  return (
    <div className="pv-review">
      {result.preview.slides.length > 0 ? (
        <DeckPlayer slides={result.preview.slides} />
      ) : (
        <Notice>This draft produces no slides. Regenerate with more detail, or fill your profile in by hand.</Notice>
      )}

      <fieldset className="pv-review-sections">
        <legend className="pv-h3">What to keep</legend>
        <p className="pv-small">
          {generated.length} section{generated.length === 1 ? '' : 's'} drafted from your description. Nothing is saved until you accept.
        </p>

        {/* One quiet list rather than option cards: up to ten rows may be
            ticked at once, and ten accent-tinted cards would spend the
            screen's violet on a checklist. */}
        <ul className="pv-review-list">
          {generated.map((row) => (
            <li key={row.section}>
              <label className="pv-review-row">
                <input type="checkbox" className="pv-focusable" checked={selected.includes(row.section)} onChange={() => toggle(row.section)} />
                <span className="pv-strong">{label(row.section)}</span>
                <span className="pv-small pv-tabular">{rowMeta(row)}</span>
              </label>
            </li>
          ))}
        </ul>

        {empty.length > 0 ? <p className="pv-small">Nothing found in your description for: {names(empty)}.</p> : null}
        {failed.length > 0 ? (
          <Notice tone="error">Couldn’t draft {names(failed)} this time. Regenerate, or add them by hand later.</Notice>
        ) : null}
      </fieldset>

      {result.warnings.length > 0 ? (
        <section className="pv-review-warnings" aria-labelledby="pv-review-warnings-title">
          <h3 className="pv-h3" id="pv-review-warnings-title">Left out, and why</h3>
          <ul>
            {result.warnings.map((warning, i) => (
              <li key={`${warning.section}-${i}`} className="pv-small">
                <span className="pv-strong">{label(warning.section)}</span> — {warning.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* The consent moment (plan, Consequences): works are public the
          moment the profile is. */}
      <p className="pv-small">
        {isPrivate
          ? 'Your profile is private, so nothing you accept is visible until you share it.'
          : `What you accept goes live on ${publicProfileLabel(profile.username)} straight away: it is what visitors see and what your agent says.`}
      </p>

      <div className="pv-review-actions">
        <Button variant="primary" size="lg" loading={accepting} disabled={selected.length === 0} onClick={() => onAccept(selected)}>
          {selected.length === 0 ? 'Pick a section to accept' : `Accept ${selected.length} section${selected.length === 1 ? '' : 's'}`}
        </Button>
        {secondaryActions}
      </div>
    </div>
  );
}
