import { useState } from 'react';
import { Button, Chip, EmptyState, Notice, Panel, SectionHead } from '@shared-components/ui';
import type { EntityType, GeneratedSection, PreviewSlideDto, ProfileDraftResponseDto, ProfileSection } from '@typings/profileApi';
import { useGenerateProfile, useProfilePreview } from '@api-hooks/profile/useProfileHooks';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { acceptPayload, generationErrorMessage } from '@app/lib/profile/draft';
import { DeckPlayer } from '../../public-profile/slides/deck/DeckPlayer';
import { DraftReview } from '../../public-profile/slides/deck/DraftReview';
import { useDirtyReporter } from '../hooks/useDirtyReporter';
import { deckGaps, knowledgeTabFor, knowledgeTabForTemplate, type KnowledgeSectionId } from '../lib/knowledgeSections';
import type { SectionProps } from '../sections/types';
import { RegenerateDrawer } from './RegenerateDrawer';

interface DisplayPreviewsProps extends SectionProps {
  onEditSource: (section: KnowledgeSectionId) => void;
}

/** A draft waiting for review, and the description it came from — saved with it on accept. */
interface PendingDraft {
  result: ProfileDraftResponseDto;
  description: string;
}

/**
 * The Displays tab: the real slide catalog the voice agent narrates, on the
 * owner's deck player — fetched from `GET /profiles/me/preview`, the same
 * projector the agent's context uses, drawn by the same stage visitors see.
 *
 * It also hosts *Regenerate from your description* (plan §9): the drawer
 * drafts every section again, the draft replaces the deck here for review,
 * and accepting sends the chosen sections through the ordinary save. An
 * unaccepted draft counts as unsaved work, so the dashboard's guard asks
 * before a navigation throws away a paid generation.
 */
export function DisplayPreviews({ profile, save, onEditSource }: DisplayPreviewsProps) {
  const preview = useProfilePreview();
  const generate = useGenerateProfile();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pending, setPending] = useState<PendingDraft | null>(null);
  const [accepting, setAccepting] = useState(false);
  useDirtyReporter('displays-draft', pending !== null);

  const slides = preview.data?.slides ?? [];
  const entityType = profile.identity.entityType;
  const savedBrief = profile.brief.text ?? '';

  const openDrawer = () => {
    generate.reset();
    setDrawerOpen(true);
  };

  const runGeneration = (raw: string) => {
    const description = raw.trim();
    generate.mutate({ description }, {
      onSuccess: (result) => {
        setPending({ result, description });
        setDrawerOpen(false);
      },
    });
  };

  const accept = async (sections: GeneratedSection[]) => {
    if (!pending) return;
    setAccepting(true);
    try {
      await save(acceptPayload(pending.result.draft, sections, pending.description));
      setPending(null);
    } catch {
      // The save toasts its own failure; the draft stays up so nothing is lost.
    } finally {
      setAccepting(false);
    }
  };

  const editAction = (slide: PreviewSlideDto) => {
    const tab = knowledgeTabForTemplate(slide.template);
    return tab ? <Button icon="edit" onClick={() => onEditSource(tab)}>Edit this section</Button> : null;
  };

  const gaps = deckGaps(profile);
  // Several sections share a dashboard tab; offer each destination once.
  const gapTabs = [...new Set(gaps.map(knowledgeTabFor))];

  return (
    <Panel as="section" aria-labelledby="pv-displays-title">
      <SectionHead
        id="pv-displays-title"
        level="h3"
        eyebrow="Visitor experience"
        title={pending ? 'Review your new draft' : 'What the agent will show'}
        description={
          pending
            ? 'The deck this draft would produce. Keep the sections you want; the rest stay as they are.'
            : 'The exact slide catalog your agent narrates from — not a mockup.'
        }
        action={
          pending ? null : (
            <div className="pv-displays-actions">
              <Chip icon="check" tone={slides.length > 0 ? 'accent' : 'default'}>
                <span className="pv-tabular">{slides.length}</span> slide{slides.length === 1 ? '' : 's'}
              </Chip>
              <Button icon="spark" loading={generate.isPending} onClick={openDrawer}>
                {savedBrief ? 'Regenerate from your description' : 'Draft from a description'}
              </Button>
            </div>
          )
        }
      />

      <div className="pv-stack">
        {pending ? (
          <DraftReview
            result={pending.result}
            profile={profile}
            accepting={accepting}
            onAccept={(sections) => void accept(sections)}
            secondaryActions={
              <>
                <Button icon="refresh" loading={generate.isPending} onClick={openDrawer}>Regenerate</Button>
                <Button variant="ghost" onClick={() => setPending(null)} disabled={accepting}>Discard draft</Button>
              </>
            }
          />
        ) : (
          <>
            {preview.isLoading ? <p className="pv-small">Loading preview…</p> : null}
            {preview.isError ? <Notice tone="error">Couldn’t load the preview. Try again shortly.</Notice> : null}

            {!preview.isLoading && !preview.isError && slides.length === 0 ? (
              <EmptyState
                icon="plus"
                title="Nothing to show yet"
                reason="Draft your sections from a description, or add them by hand, and your agent will have something to display."
                action={<Button variant="primary" icon="spark" onClick={openDrawer}>Draft from a description</Button>}
              />
            ) : null}

            {slides.length > 0 ? <DeckPlayer slides={slides} actions={editAction} /> : null}

            {gaps.length > 0 ? (
              <Notice>
                Not yet part of the story: {gaps.map((section) => sectionLabel(section, entityType)).join(', ')}. Each one
                becomes a slide the moment you add to it.{' '}
                {gapTabs.map((tab) => (
                  <Button key={tab} variant="ghost" icon="plus" onClick={() => onEditSource(tab)}>
                    Add {gapLabel(tab, gaps, entityType)}
                  </Button>
                ))}
              </Notice>
            ) : null}
          </>
        )}
      </div>

      {drawerOpen ? (
        <RegenerateDrawer
          onClose={() => setDrawerOpen(false)}
          initialDescription={pending?.description ?? savedBrief}
          generating={generate.isPending}
          error={generate.isError ? generationErrorMessage(generate.error) : null}
          onGenerate={runGeneration}
        />
      ) : null}
    </Panel>
  );
}

/** The button's noun: the section's own name, or "proof" for the tab the proof sections share. */
function gapLabel(tab: KnowledgeSectionId, gaps: readonly ProfileSection[], entityType: EntityType): string {
  const inTab = gaps.filter((section) => knowledgeTabFor(section) === tab);
  return inTab.length === 1 ? sectionLabel(inTab[0], entityType).toLowerCase() : 'proof and media';
}
