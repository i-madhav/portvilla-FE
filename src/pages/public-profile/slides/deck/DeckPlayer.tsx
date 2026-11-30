import { useState, type ReactNode } from 'react';
import { Button } from '@shared-components/ui';
import type { PreviewSlideDto } from '@typings/profileApi';
import type { IncomingSlide } from '@typings/slides';
import { dwellFor, type DwellConfig } from '@app/lib/ui/dwell';
import { useDeckNavigation } from '../../hooks/useDeckNavigation';
import { SlideStage } from '../SlideStage';
import { DeckControls } from './DeckControls';
import { Filmstrip } from './Filmstrip';
import { PresentMode } from './PresentMode';

/**
 * How long autoplay stays on a slide: roughly the time the agent takes to say
 * its summary aloud (about 150 words a minute) plus the entrance, within
 * bounds so a two-word line still gets a look and nothing stalls.
 */
const DECK_DWELL: DwellConfig = { baseMs: 1500, perWordMs: 400, minMs: 4000, maxMs: 15000 };

/** The preview's slide has `id`; the stage, built for the LiveKit channel, reads `slideId`. */
function toIncomingSlide(slide: PreviewSlideDto): IncomingSlide {
  return { slideId: slide.id, template: slide.template, title: slide.title, payload: slide.payload };
}

export interface DeckPlayerProps {
  slides: readonly PreviewSlideDto[];
  /**
   * The host's controls for the slide on screen, shown under the transport —
   * the dashboard's *Edit this section*. Review hosts pass none.
   */
  actions?: (slide: PreviewSlideDto) => ReactNode;
}

/**
 * The owner's deck (plan §9): the slide on the real stage, *What the agent
 * will say* beside it, a filmstrip of the whole catalog, ← → keys, an
 * autoplay that waits for Play, and Present for showing a client.
 *
 * It knows slides and talk tracks and nothing about sections, so the
 * dashboard's Displays tab and both draft reviews host the same player and
 * add their own actions around it.
 */
export function DeckPlayer({ slides, actions }: DeckPlayerProps) {
  const deck = useDeckNavigation(slides.length, (at) => dwellFor(slides[at]?.talkTrack.summary ?? '', DECK_DWELL));
  const [presenting, setPresenting] = useState(false);

  const current = slides[deck.index];
  if (!current) return null;
  const slide = toIncomingSlide(current);

  return (
    <div className="pv-deck" onKeyDown={deck.onKeyDown}>
      <div className="pv-deck-main">
        {/* Focusable so the keys work from the slide itself; hovering or
            focusing it holds autoplay while the owner reads. */}
        <div
          className="pv-deck-screen pv-focusable"
          role="group"
          aria-roledescription="slide"
          aria-label={`${deck.index + 1} of ${deck.count}: ${current.title}`}
          tabIndex={0}
          {...deck.pauseProps}
        >
          <SlideStage slide={slide} />
        </div>

        <div className="pv-deck-side">
          <div className="pv-deck-caption">
            <p className="pv-eyebrow">What the agent will say</p>
            <p className="pv-body">{current.talkTrack.summary}</p>
            {deck.held ? <p className="pv-small">Paused while you look.</p> : null}
          </div>
          <DeckControls
            deck={deck}
            title={current.title}
            trailing={<Button icon="eye" onClick={() => setPresenting(true)}>Present</Button>}
          />
          <p className="pv-small">Use ← → to step through. Visitors never see this caption.</p>
          {actions ? <div className="pv-deck-actions">{actions(current)}</div> : null}
        </div>
      </div>

      <Filmstrip slides={slides} index={deck.index} onPick={deck.goTo} />

      <PresentMode
        open={presenting}
        onClose={() => setPresenting(false)}
        slide={slide}
        controls={
          <DeckControls
            deck={deck}
            title={current.title}
            trailing={<Button icon="close" onClick={() => setPresenting(false)}>Exit</Button>}
          />
        }
      />
    </div>
  );
}
