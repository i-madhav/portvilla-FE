import { useEffect, useRef, useState } from 'react';
import { useGenerateProfile, useProfilePreview } from '@api-hooks/profile/useProfileHooks';
import { Button, ButtonLink, EmptyState, ErrorState, Modal, Notice, SectionHead, Skeleton } from '@shared-components/ui';
import type {
  GeneratedSection, PreviewSlideDto, ProfileDataResponseDto, ProfileDraftResponseDto, UpdateProfilePayload,
} from '@typings/profileApi';
import { acceptPayload, generationErrorMessage } from '@app/lib/profile/draft';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { ROUTES } from '@routes/index';
import { DeckPlayer } from '../../public-profile/slides/deck/DeckPlayer';
import { DraftReview } from '../../public-profile/slides/deck/DraftReview';
import { useDirtyReporter } from '../hooks/useDirtyReporter';
import { useDashboard } from '../lib/context';
import { deckGaps, sectionForTemplate } from '../lib/knowledgeSections';
import { Elapsed, RegenerateDrawer } from './RegenerateDrawer';


/** A draft waiting for review, and the description it came from, saved with it on accept. */
interface PendingDraft {
  result: ProfileDraftResponseDto;
  description: string;
}

/** One generation that really can be stopped, by Cancel or by leaving the page. */
function useDraftRun(onDone: (draft: PendingDraft) => void) {
  const generate = useGenerateProfile();
  const request = useRef<AbortController | null>(null);
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => () => request.current?.abort(), []);

  return {
    startedAt: generate.isPending ? startedAt : null,
    error: generate.isError ? generationErrorMessage(generate.error) : null,
    start: (description: string) => {
      request.current = new AbortController();
      setStartedAt(Date.now());
      generate.mutate({ description, signal: request.current.signal }, {
        onSuccess: (result) => onDone({ result, description }),
      });
    },
    cancel: () => {
      request.current?.abort();
      generate.reset();
    },
  };
}

/** What `payload` is about to overwrite, so that Undo can put it back. */
function beforeAccept(profile: ProfileDataResponseDto, payload: UpdateProfilePayload): UpdateProfilePayload {
  const { identity, social, brief, ...lists } = payload;
  const previous: Record<string, unknown> = {};
  for (const section of Object.keys(lists) as (keyof typeof lists)[]) previous[section] = profile[section];
  // Identity merges field by field: a field that was empty has to be cleared, not left out.
  if (identity) {
    previous.identity = Object.fromEntries(
      (Object.keys(identity) as (keyof typeof identity)[]).map((field) => [field, profile.identity[field] ?? null]),
    );
  }
  if (social) previous.social = profile.social;
  if (brief) previous.brief = { text: profile.brief.text };
  return previous as UpdateProfilePayload;
}

function DeckSkeleton() {
  return (
    <div className="pv-deck" role="status" aria-label="Loading your slides">
      <div className="pv-deck-main">
        <div className="pv-deck-screen"><Skeleton height={360} shape="tile" /></div>
        <div className="pv-deck-side"><Skeleton height={96} shape="tile" /><Skeleton height={32} /></div>
      </div>
      <Skeleton height={64} shape="tile" />
    </div>
  );
}

/** The deck the agent shows visitors, and drafting everything again from a description. */
export function PreviewSection() {
  const { profile, save, commit, offerUndo, jumpToKnowledge } = useDashboard();
  const preview = useProfilePreview();
  const [draft, setDraft] = useState<PendingDraft | null>(null);
  // `null` until the owner edits it, so it follows the saved description.
  const [edited, setEdited] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const run = useDraftRun((result) => {
    setDraft(result);
    setEdited(null);
    setDrawerOpen(false);
  });
  const drafting = run.startedAt !== null;

  const used = draft?.description ?? profile.brief.text ?? '';
  const description = edited ?? used;
  const unusedEdit = description.trim() !== '' && description.trim() !== used.trim();

  useDirtyReporter('Slide preview: a draft you haven’t accepted', draft !== null);
  useDirtyReporter('Slide preview: a draft still being written', drafting);
  useDirtyReporter('Slide preview: description changes you haven’t drafted from', unusedEdit);

  // Accepting, discarding and a new draft each swap the page under the focused control.
  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(draft);
  useEffect(() => {
    if (shown.current !== draft) top.current?.focus();
    shown.current = draft;
  }, [draft]);

  const openDrawer = () => setDrawerOpen(true);
  const generate = () => run.start(description.trim());

  const accept = async (sections: GeneratedSection[]) => {
    if (!draft) return;
    const payload = acceptPayload(draft.result.draft, sections, draft.description);
    const previous = beforeAccept(profile, payload);
    setAccepting(true);
    const saved = await commit(payload);
    setAccepting(false);
    if (!saved) return;
    setDraft(null);
    offerUndo('Draft accepted', previous, () => save(previous));
  };

  const discard = () => {
    // The description was typed, the draft only made from it: keep it in the box.
    if (draft && edited === null) setEdited(draft.description);
    setDraft(null);
    setDiscarding(false);
  };

  const slides = preview.data?.slides;
  const empty = slides?.length === 0;

  const draftButton = (
    <Button variant="action" icon="spark" onClick={openDrawer}>
      {run.startedAt !== null
        ? <>Drafting… <Elapsed since={run.startedAt} /></>
        : !empty && (draft || profile.brief.text) ? 'Draft again' : 'Draft from a description'}
    </Button>
  );

  const gaps = deckGaps(profile);

  const editAction = (slide: PreviewSlideDto) => {
    const section = sectionForTemplate(slide.template);
    return section ? <Button icon="edit" onClick={() => jumpToKnowledge(section)}>Edit this section</Button> : null;
  };

  return (
    <div className="pv-preview" ref={top} tabIndex={-1}>
      {!draft && !empty ? (
        <SectionHead
          title={slides ? `${slides.length} ${slides.length === 1 ? 'slide' : 'slides'}` : 'Slides'}
          description="What your agent can open for a visitor, made from your saved sections. Your page shows it in its own way: use View page to see it there."
          action={
            <div className="pv-preview-actions">
              {slides && preview.isFetching ? <p className="pv-small" role="status">Updating…</p> : null}
              {slides || drafting ? draftButton : null}
            </div>
          }
        />
      ) : null}

      {run.error && !drawerOpen ? (
        <div className="pv-preview-problem">
          <Notice tone="error">{run.error}</Notice>
          <Button icon="refresh" onClick={() => { openDrawer(); generate(); }}>Try again</Button>
        </div>
      ) : null}

      {draft ? (
        <>
          <SectionHead title="Review your new draft" description="Nothing on your profile changes until you accept." />
          <DraftReview
            result={draft.result}
            profile={profile}
            accepting={accepting}
            onAccept={(sections) => void accept(sections)}
            secondaryActions={
              <>
                {draftButton}
                <Button variant="tertiary" danger disabled={accepting} onClick={() => setDiscarding(true)}>Discard draft</Button>
              </>
            }
          />
        </>
      ) : slides === undefined ? (
        preview.isError ? (
          <ErrorState
            title="Couldn’t load your slides"
            reason="Your saved profile is safe. Check your connection and try again."
            onRetry={() => void preview.refetch()}
            retrying={preview.isFetching}
          />
        ) : <DeckSkeleton />
      ) : empty ? (
        <EmptyState
          title="No slides yet"
          reason="Slides are made from your saved sections, and there is nothing to make one from. Draft them from a description."
          action={draftButton}
        />
      ) : (
        <>
          {preview.isError && !preview.isFetching ? (
            <div className="pv-preview-problem">
              <Notice tone="error">Couldn’t update the slides, so these may be out of date.</Notice>
              <Button icon="refresh" onClick={() => void preview.refetch()}>Try again</Button>
            </div>
          ) : null}
          <DeckPlayer slides={slides} actions={editAction} />
          {gaps.length > 0 ? (
            <section className="pv-preview-gaps" aria-labelledby="pv-preview-gaps-title">
              <h3 className="pv-h3" id="pv-preview-gaps-title">Not in the slides yet</h3>
              <ul>
                {gaps.map((section) => (
                  <li key={section}>
                    <ButtonLink size="sm" icon="plus" to={`${ROUTES.KNOWLEDGE}/${section}`}>
                      {sectionLabel(section, profile.identity.entityType)}
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      {drawerOpen ? (
        <RegenerateDrawer
          description={description}
          onDescriptionChange={setEdited}
          startedAt={run.startedAt}
          error={run.error}
          onGenerate={generate}
          onCancel={run.cancel}
          onClose={() => setDrawerOpen(false)}
        />
      ) : null}

      <Modal
        open={discarding}
        onClose={() => setDiscarding(false)}
        role="alertdialog"
        title="Discard this draft?"
        footer={
          <>
            <Button onClick={() => setDiscarding(false)}>Keep draft</Button>
            <Button danger icon="trash" onClick={discard}>Discard draft</Button>
          </>
        }
      >
        <p className="pv-body">
          Your saved profile stays as it is. Getting a draft back means drafting again, and it may come out differently.
        </p>
      </Modal>
    </div>
  );
}
