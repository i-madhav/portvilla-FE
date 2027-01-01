import { useCallback, useEffect, useRef } from 'react';

/* Each frame closes this share of the gap to the scroll position: settles in about 0.25 s. */
const EASE = 0.16;
const SETTLED = 0.0005;

/**
 * The intro's progress, 0 → 1, from the page's own scroll.
 *
 * The intro is a tall block (`intro`) holding a sticky, viewport-high stage
 * (`stage`); progress is how far the page has scrolled through the difference.
 * CSS owns that length, so there is one source for it. Scroll only sets a goal:
 * one rAF loop eases toward it and calls `onFrame`, and stops once settled.
 * Past the end the stage is no longer pinned, so progress snaps to 1 rather
 * than trailing a hero that is already scrolling away.
 *
 * `onFrame` should write styles through refs: one React render per frame
 * would bring back the lag this replaces (GSAP's `scrub: 20`).
 *
 * `still` (reduced motion, phones) skips the intro: one frame at the end, no
 * scroll listening; the stage is then simply the hero.
 */
export function useIntroProgress(
  intro: React.RefObject<HTMLElement>,
  stage: React.RefObject<HTMLElement>,
  onFrame: (p: number) => void,
  still: boolean,
): { skip: () => void } {
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const startRef = useRef(0);
  const rangeRef = useRef(1);

  useEffect(() => {
    if (still) {
      onFrameRef.current(1);
      return;
    }
    let p = 0;
    let goal = 0;
    let raf = 0;

    const measure = () => {
      const block = intro.current;
      if (!block || !stage.current) return;
      /*
       * The intro is the first card of the landing's stack (useCardStack): sticky
       * itself, so once stuck its own box has moved. It opens its parent, which
       * never moves, so the parent's top is where it starts.
       */
      startRef.current = (block.parentElement ?? block).getBoundingClientRect().top + window.scrollY;
      rangeRef.current = Math.max(1, block.offsetHeight - stage.current.offsetHeight);
    };
    const travelled = () => window.scrollY - startRef.current;
    const read = () => { goal = Math.min(1, Math.max(0, travelled() / rangeRef.current)); };

    const tick = () => {
      raf = 0;
      const gap = goal - p;
      const pinned = travelled() < rangeRef.current;
      p = !pinned || Math.abs(gap) < SETTLED ? goal : p + gap * EASE;
      onFrameRef.current(p);
      if (p !== goal) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      read();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => {
      measure();
      kick();
    };

    measure();
    read();
    p = goal; /* a reload part-way down starts where the page is, without easing in */
    onFrameRef.current(p);

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
    };
  }, [intro, stage, still]);

  /* To the end of the intro: the hero, formed. Instant, so it is not a second animation. */
  const skip = useCallback(() => {
    window.scrollTo({ top: startRef.current + rangeRef.current, behavior: 'instant' });
  }, []);

  return { skip };
}
