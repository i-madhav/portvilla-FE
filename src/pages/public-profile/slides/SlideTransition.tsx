import type { ReactNode } from 'react';
import type { FocusKey, IncomingSlide } from '@typings/slides';
import { useCrossfade } from '../hooks/useCrossfade';
import { useSlideFocus } from '../hooks/useSlideFocus';
import { SLIDE_LEAVE_MS } from '../lib/motion';

/**
 * Hosts the slide change: the outgoing slide leaves (200ms, `ease-exit`,
 * fading and lifting 8px) while the incoming one fades in over 280ms and its
 * lines rise in order (plan §7). Both occupy the same grid cell, so the stage
 * never jumps between them.
 *
 * The leaving layer is hidden from assistive technology and from the pointer
 * the moment it starts leaving — it is already the past. It also drops the
 * focus: only the live slide can be pointed at.
 *
 * The crossfade is keyed by slide id alone, so the same slide with a new
 * `focusKey` re-renders in place — no crossfade, no entrance replay (§15).
 */
export function SlideTransition({ slide, focusKey, render }: {
  slide: IncomingSlide;
  focusKey: FocusKey | null;
  render: (slide: IncomingSlide, focusKey: FocusKey | null) => ReactNode;
}) {
  const layers = useCrossfade(slide, slide.slideId, SLIDE_LEAVE_MS);

  return (
    <>
      {layers.map((layer) => {
        const layerFocus = layer.leaving ? null : focusKey;
        return (
          <SlideLayer key={layer.key} leaving={layer.leaving} focusKey={layerFocus}>
            {render(layer.item, layerFocus)}
          </SlideLayer>
        );
      })}
    </>
  );
}

function SlideLayer({ leaving, focusKey, children }: {
  leaving: boolean;
  focusKey: FocusKey | null;
  children: ReactNode;
}) {
  const ref = useSlideFocus<HTMLDivElement>(focusKey);
  return (
    <div
      ref={ref}
      className="pv-slide-layer"
      data-phase={leaving ? 'leave' : 'enter'}
      aria-hidden={leaving || undefined}
    >
      {children}
    </div>
  );
}
