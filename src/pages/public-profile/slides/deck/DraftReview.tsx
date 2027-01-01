import { useRef, useState, type ReactNode } from 'react';
import { Button, IconButton, Notice } from '@shared-components/ui';
import type {
  GeneratedSection,
  ProfileDataResponseDto,
  ProfileDraft,
  ProfileDraftResponseDto,
} from '@typings/profileApi';
import { SlideTemplate } from '@typings/slides';
import { publicProfileLabel } from '@app/lib/api';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { defaultAcceptedSections, summariseDraft, type DraftSectionSummary } from '@app/lib/profile/draft';
import { DeckPlayer } from './DeckPlayer';

import '../slides.css';

export interface DraftReviewProps {
  result: ProfileDraftResponseDto;
  /** The saved profile the draft would change — for counts and the defaults. */
  profile: ProfileDataResponseDto;
  accepting: boolean;
  onAccept: (sections: GeneratedSection[]) => void;
  /** The host's other ways out: regenerate, fix by hand, discard. */
  secondaryActions: ReactNode;
  /** A second way to accept, for a host that opens the editor afterwards: it needs the ticks. */
  fixByHand?: { saving: boolean; onFix: (sections: GeneratedSection[]) => void };
}

/** Which of the deck's slides show a section. */
const SECTION_TEMPLATES: Record<GeneratedSection, readonly string[]> = {
  identity: [SlideTemplate.Identity],
  capabilities: [SlideTemplate.Capabilities],
  timeline: [SlideTemplate.Timeline],
  works: [SlideTemplate.Work, SlideTemplate.WorkStage],
  offerings: [SlideTemplate.Offerings],
  metrics: [SlideTemplate.Metrics],
  testimonials: [SlideTemplate.Testimonials],
  team: [SlideTemplate.Team],
  content: [SlideTemplate.Content],
  social: [SlideTemplate.Contact],
};

/** What a drafted section says, in a line, so it can be judged without the deck. */
function contentsOf(draft: ProfileDraft, section: GeneratedSection): string {
  const list = (items: (string | null | undefined)[], separator = ', ') => items.filter(Boolean).join(separator);
  switch (section) {
    case 'identity': {
      const i = draft.identity;
      return list([i?.tagline, i?.bio, i?.about, i?.location, i?.foundedOrBorn, i?.industry, i?.availability], ' · ');
    }
    case 'social': {
      const s = draft.social;
      return list([...(s?.links ?? []).map((link) => link.url), s?.email, s?.phone, s?.calendarUrl]);
    }
    case 'capabilities':
    case 'works':
    case 'offerings':
    case 'team':
      return list((draft[section] ?? []).map((entry) => entry.name));
    case 'timeline':
      return list((draft.timeline ?? []).map((entry) => list([entry.label, entry.organization], ' at ')), ' · ');
    case 'metrics':
      return list((draft.metrics ?? []).map((entry) => `${entry.value} ${entry.label}`), ' · ');
    case 'testimonials':
      return list((draft.testimonials ?? []).map((entry) => entry.author));
    case 'content':
      return list((draft.content ?? []).map((entry) => entry.title), ' · ');
  }
}

function countLabel({ drafted, saved, replaces, section }: DraftSectionSummary): string {
  const noun = section === 'identity' || section === 'social' ? 'detail' : 'item';
  const found = `${drafted} ${noun}${drafted === 1 ? '' : 's'}`;
  if (saved === 0) return found;
  return replaces ? `${found} · replaces ${saved} you saved` : `${found} · changes only those`;
}

/**
 * A generated draft, reviewed before anything is saved (plan §10): one
 * checkbox per section it filled with what that section says, what it found
 * nothing for and left out, the ways on, and then the deck it would produce.
 * The decision comes first so no one scrolls past a deck to reach it.
 *
 * The ticks start on the sections the profile has nothing in yet, so a
 * regenerate never silently replaces what the owner wrote by hand. Accepting
 * is the host's `PATCH` — this component only collects the choice.
 */
export function DraftReview({ result, profile, accepting, onAccept, secondaryActions, fixByHand }: DraftReviewProps) {
  const entityType = profile.identity.entityType;
  const summaries = summariseDraft(result, profile);
  const [selected, setSelected] = useState<GeneratedSection[]>(() => defaultAcceptedSections(summaries));
  const [shown, setShown] = useState<GeneratedSection | null>(null);
  const [asked, setAsked] = useState(false);
  const [reviewing, setReviewing] = useState(result);
  const previewRef = useRef<HTMLElement>(null);

  // A fresh draft (Regenerate) starts from its own defaults. Adjusted during
  // render, React's pattern for state that follows a prop.
  if (reviewing !== result) {
    setReviewing(result);
    setSelected(defaultAcceptedSections(summaries));
    setShown(null);
    setAsked(false);
  }

  const generated = summaries.filter((row) => row.status === 'generated' && row.drafted > 0);
  const failed = summaries.filter((row) => row.status === 'failed');
  const empty = summaries.filter((row) => !generated.includes(row) && !failed.includes(row));
  const label = (section: GeneratedSection) => sectionLabel(section, entityType);
  const names = (rows: DraftSectionSummary[]) => rows.map((row) => label(row.section)).join(', ');
  const slidesOf = (section: GeneratedSection) =>
    result.preview.slides.filter((slide) => SECTION_TEMPLATES[section].includes(slide.template));
  const otherWarnings = result.warnings.filter((warning) => !generated.some((row) => row.section === warning.section));

  const toggle = (section: GeneratedSection) =>
    setSelected((current) => (current.includes(section) ? current.filter((s) => s !== section) : [...current, section]));

  const show = (section: GeneratedSection) => {
    setShown(shown === section ? null : section);
    if (shown !== section) previewRef.current?.scrollIntoView({ block: 'nearest' });
  };

  const withSelection = (act: (sections: GeneratedSection[]) => void) => () => {
    if (selected.length === 0) setAsked(true);
    else act(selected);
  };

  const count = selected.length;
  const isPrivate = profile.visibility === 'private';

  return (
    <div className="pv-review">
      <fieldset className="pv-review-sections">
        <legend className="pv-h3">What to keep</legend>
        {generated.length > 0 ? (
          <ul className="pv-review-list">
            {generated.map((row) => (
              <li key={row.section} className="pv-review-item">
                <label className="pv-review-row">
                  <input type="checkbox" className="pv-focusable" checked={selected.includes(row.section)} onChange={() => toggle(row.section)} />
                  <span className="pv-review-text">
                    <span>
                      <span className="pv-strong">{label(row.section)}</span>{' '}
                      <span className="pv-small pv-tabular">{countLabel(row)}</span>
                    </span>
                    <span className="pv-small pv-review-contents">{contentsOf(result.draft, row.section)}</span>
                    {result.warnings.filter((warning) => warning.section === row.section).map((warning, i) => (
                      <span key={i} className="pv-small pv-review-note">Note: {warning.message}</span>
                    ))}
                  </span>
                </label>
                {slidesOf(row.section).length > 0 ? (
                  <IconButton
                    label={`Preview ${label(row.section)}`}
                    name="eye"
                    aria-pressed={shown === row.section}
                    onClick={() => show(row.section)}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <Notice>This draft has nothing to keep. Add more to your description, or draft it again.</Notice>
        )}

        {failed.length > 0 ? (
          <Notice tone="error">Couldn’t draft {names(failed)} this time. Draft again, or add them by hand later.</Notice>
        ) : null}
        {empty.length > 0 ? (
          <p className="pv-small">Left empty, your description had nothing for: {names(empty)}. You can add these later.</p>
        ) : null}
        {otherWarnings.map((warning, i) => (
          <p key={`${warning.section}-${i}`} className="pv-small">
            <span className="pv-strong">{label(warning.section)}:</span> {warning.message}
          </p>
        ))}
      </fieldset>

      {asked && count === 0 ? (
        <Notice tone="error">Tick at least one section to keep. For a different draft, change your description or draft again.</Notice>
      ) : null}

      {/* The consent moment (plan, Consequences): works are public the
          moment the profile is. */}
      <p className="pv-small">
        {isPrivate
          ? 'Your profile is private, so nothing you accept is visible until you share it.'
          : `What you accept goes live on ${publicProfileLabel(profile.username)} straight away: it is what visitors see and what your agent says.`}
      </p>

      <div className="pv-review-actions pv-review-decide">
        <Button variant="primary" size="lg" loading={accepting} disabled={fixByHand?.saving} onClick={withSelection(onAccept)}>
          {count === 0 ? 'Accept sections' : `Accept ${count} section${count === 1 ? '' : 's'}`}
        </Button>
        {fixByHand ? (
          <Button size="lg" icon="edit" loading={fixByHand.saving} disabled={accepting} onClick={withSelection(fixByHand.onFix)}>
            Save and fix details by hand
          </Button>
        ) : null}
        {secondaryActions}
      </div>

      <section ref={previewRef} className="pv-review-preview" aria-labelledby="pv-review-preview-title">
        <div className="pv-review-actions">
          <h3 className="pv-h3" id="pv-review-preview-title">
            {shown ? `Preview: ${label(shown)}` : 'Preview of the whole draft'}
          </h3>
          <span className="pv-spacer" />
          {shown ? <Button variant="tertiary" onClick={() => setShown(null)}>Show all slides</Button> : null}
        </div>
        {result.preview.slides.length > 0 ? (
          // Remounted per choice so it opens on that section's first slide.
          <DeckPlayer key={shown ?? 'all'} slides={shown ? slidesOf(shown) : result.preview.slides} />
        ) : (
          <Notice>This draft produces no slides. Draft again with more detail, or fill your profile in by hand.</Notice>
        )}
      </section>
    </div>
  );
}
