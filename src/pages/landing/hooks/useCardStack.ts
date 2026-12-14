import { useEffect, type RefObject } from 'react';

/* A covered card at full cover: this much smaller, corners this round (px, --pv-r-stage). How much darker is landing.css's. */
const SINK = { scale: 0.1, radius: 28 };

/* It shrinks toward this share of the way down the part of it on screen. */
const ORIGIN = 0.4;

/* Once a card has arrived it holds for this share of a screen of scroll before the next one starts to cover it. */
const DWELL = 0.5;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The landing's sections as a stack of full-bleed cards (launch 1.6, the
 * canvas's "Scroll patterns" board, pattern B).
 *
 * Every `[data-card]` under `root` is sticky (landing.css) and the next one
 * slides up over it, all the way to the top: the header floats over the
 * cards. This hook does what CSS cannot:
 *
 * - It pins each card where all of it is seen: at the top, or at its own
 *   bottom edge when it is taller than the window (the intro, or any card on a
 *   short screen).
 * - It holds each card for half a screen of scroll once it has arrived (a
 *   margin before the next one), so one flick of the wheel does not carry the
 *   visitor through it.
 * - It sinks a card back while the next one covers it: smaller, rounder, and
 *   darker through `--pv-sink` (a shade drawn over it in landing.css, so the
 *   card itself is never re-painted), as a function of scroll position alone,
 *   so it scrubs both ways and stops when the visitor does.
 * - Once a card is wholly covered it is marked `data-covered` and not drawn
 *   (opacity 0, so it keeps its place in the tab order); its orb stops.
 * - It brings a covered card back when the keyboard lands in it (Shift+Tab,
 *   a screen reader) or a link points into it, since the browser sees a stuck
 *   card as already on screen.
 * - A sticky card only sticks inside its own container, so where the next
 *   card is in another one (the landing's <main>, then its <footer>, kept
 *   apart for their landmarks) the first container gets a tail as tall as
 *   that card plus the hold (`--pv-stack-tail`, drawn by landing.css) and the
 *   card is pulled up over it: the last card in <main> stays put while the
 *   footer slides over it.
 *
 * The cards follow one another in the flow, so each one's place on the page is
 * the sum of the heights and holds before it. A stuck card's own box cannot
 * give that. `still` (reduced motion) keeps the stack and drops the sinking.
 */
export function useCardStack(root: RefObject<HTMLElement>, still: boolean) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;

    let cards: HTMLElement[] = [];
    let tops: number[] = [];
    let heights: number[] = [];
    let cover: number[] = [];
    let vh = 0;
    let raf = 0;

    const layout = () => {
      cards = [...page.querySelectorAll<HTMLElement>('[data-card]')];
      vh = window.innerHeight;
      const dwell = Math.round(DWELL * vh);
      /* The first card opens its container, which is never stuck itself. */
      let y = (cards[0]?.parentElement?.getBoundingClientRect().top ?? 0) + window.scrollY;
      tops = [];
      heights = [];
      cards.forEach((card, i) => {
        const h = card.offsetHeight;
        const pin = Math.min(0, vh - h);
        card.style.top = `${pin}px`;
        card.style.transformOrigin = `50% ${(ORIGIN * vh - pin).toFixed(0)}px`;
        if (i > 0) y += dwell;
        tops.push(y);
        heights.push(h);
        y += h;

        const next = cards[i + 1];
        const box = card.parentElement;
        if (!next || !box) return;
        if (next.parentElement === box) {
          next.style.marginTop = `${dwell}px`;
        } else {
          const tail = next.offsetHeight;
          box.style.setProperty('--pv-stack-tail', `${tail + dwell}px`);
          next.style.marginTop = `${-tail}px`;
        }
      });
      cover = cards.map(() => -1);
    };

    /* Reads scrollY once, writes only the cards whose cover changed. */
    const frame = () => {
      raf = 0;
      const sy = window.scrollY;
      for (let i = 0; i < cards.length; i++) {
        const next = i + 1 < cards.length ? tops[i + 1] - sy : vh;
        const c = clamp01((vh - next) / vh);
        if (c === cover[i]) continue;
        cover[i] = c;
        const card = cards[i];
        if (c === 1) card.dataset.covered = '';
        else delete card.dataset.covered;
        const sink = still ? 0 : c;
        const { style } = card;
        if (sink === 0) {
          style.transform = '';
          style.borderRadius = '';
          style.removeProperty('--pv-sink');
        } else {
          style.transform = `scale(${(1 - SINK.scale * sink).toFixed(4)})`;
          style.borderRadius = `${(SINK.radius * sink).toFixed(1)}px`;
          style.setProperty('--pv-sink', sink.toFixed(3));
        }
      }
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const relayout = () => {
      layout();
      kick();
    };

    /*
     * Back to the card the keyboard has moved into, with the focused control a
     * third of the way down; instant, so it never races the focus ring. A
     * click focuses without :focus-visible and leaves the page where it is.
     */
    const onFocus = (event: FocusEvent) => {
      const target = event.target as Element;
      const card = target.closest<HTMLElement>('[data-card]');
      const i = card ? cards.indexOf(card) : -1;
      if (!card || i < 0 || cover[i] <= 0 || !target.matches(':focus-visible')) return;
      const within = target.getBoundingClientRect().top - card.getBoundingClientRect().top;
      const want = tops[i] + within - vh / 3;
      const top = Math.min(Math.max(want, tops[i]), tops[i] + heights[i] - vh);
      window.scrollTo({ top, behavior: 'instant' });
    };

    /* A link to a section: to where its card arrives (smooth unless reduced motion, per base.css). */
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const id = link?.hash.slice(1);
      const card = id ? document.getElementById(id)?.closest<HTMLElement>('[data-card]') : null;
      const i = card ? cards.indexOf(card) : -1;
      if (i < 0 || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      window.history.pushState(null, '', `#${id}`);
      window.scrollTo({ top: tops[i] });
    };

    layout();
    frame();
    const observer = new ResizeObserver(relayout);
    for (const card of cards) observer.observe(card);
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', relayout);
    page.addEventListener('focusin', onFocus);
    page.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', relayout);
      page.removeEventListener('focusin', onFocus);
      page.removeEventListener('click', onClick);
      for (const card of cards) {
        Object.assign(card.style, { top: '', marginTop: '', transform: '', borderRadius: '', transformOrigin: '' });
        card.style.removeProperty('--pv-sink');
        delete card.dataset.covered;
        card.parentElement?.style.removeProperty('--pv-stack-tail');
      }
    };
  }, [root, still]);
}
