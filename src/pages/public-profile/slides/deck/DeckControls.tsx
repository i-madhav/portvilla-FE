import type { ReactNode } from 'react';
import { Button, IconButton } from '@shared-components/ui';
import type { DeckNavigation } from '../../hooks/useDeckNavigation';

/**
 * Previous, position, next, and Play/Pause — the same row inline and in
 * Present mode, which differ only in the control at the end (`trailing`:
 * Present, or Exit).
 *
 * The edge buttons stay enabled at the ends and simply do nothing there: a
 * button disabled under the pointer drops focus to the page, and the deck's
 * keys would stop reaching it.
 */
export function DeckControls({ deck, title, trailing }: {
  deck: DeckNavigation;
  /** The current slide's title, for the position announcement. */
  title: string;
  trailing: ReactNode;
}) {
  const position = deck.index + 1;

  return (
    <div className="pv-deck-controls">
      <IconButton label="Previous slide" name="chevron-left" onClick={() => deck.step(-1)} />
      <span className="pv-small pv-mono pv-tabular" aria-hidden="true">{position} / {deck.count}</span>
      <IconButton label="Next slide" name="chevron-right" onClick={() => deck.step(1)} />
      {deck.count > 1 ? (
        <Button icon={deck.playing ? 'pause' : 'play'} aria-pressed={deck.playing} onClick={deck.playing ? deck.stop : deck.play}>
          {deck.playing ? 'Pause' : 'Play'}
        </Button>
      ) : null}
      {trailing}
      <p className="pv-sr" aria-live="polite">Slide {position} of {deck.count}: {title}</p>
    </div>
  );
}
