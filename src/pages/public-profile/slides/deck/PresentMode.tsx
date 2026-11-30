import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { IncomingSlide } from '@typings/slides';
import { useDialog } from '@app/hooks/useDialog';
import { SlideStage } from '../SlideStage';

/**
 * The deck, full-viewport, for showing a client: the stage enlarged on the
 * ink ground with the controls beneath it, and nothing else.
 *
 * No caption. The talk track is the agent's script, and a client watching a
 * presentation is a visitor — visitors never see talk tracks (plan §9).
 *
 * A dialog on the shared `useDialog`, so Escape, the focus trap and focus
 * returning to Present behave exactly as in `Modal` and `Drawer`. Not `Modal`
 * itself: that is a 440px card with a title and a footer, and this is the
 * whole screen. Key events bubble out of the portal through React, so the
 * deck's own ← → handler keeps working while presenting.
 *
 * Only the controls carry `data-ground="ink"`: on the root it would invert
 * the slide's own type, which sits on the paper stage, to ink-ground colours.
 */
export function PresentMode({ open, onClose, slide, controls }: {
  open: boolean;
  onClose: () => void;
  slide: IncomingSlide;
  controls: ReactNode;
}) {
  const ref = useDialog(open, onClose);
  if (!open) return null;

  return createPortal(
    <div ref={ref} className="pv-present" role="dialog" aria-modal="true" aria-label="Presenting your deck" tabIndex={-1}>
      <div className="pv-present-screen">
        <SlideStage slide={slide} />
      </div>
      <div className="pv-present-bar" data-ground="ink">{controls}</div>
    </div>,
    document.body,
  );
}
