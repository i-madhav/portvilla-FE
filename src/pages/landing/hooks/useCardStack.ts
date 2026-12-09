import { useEffect, type RefObject } from 'react';

/* A covered card at full cover: this much smaller, this much darker, corners this round (px, --pv-r-stage). */
const SINK = { scale: 0.1, dim: 0.5, radius: 28 };

/* It shrinks toward this share of the way down the part of it on screen. */
const ORIGIN = 0.4;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The landing's sections as a stack of full-bleed cards (launch 1.6, the
 * canvas's "Scroll patterns" board, pattern B).
 *
 * Every `[data-card]` under `root` is sticky (landing.css) and the next one
 * slides up over it. This hook does what CSS cannot:
 *
 * - It pins each card where all of it is seen: under the header, or at its own
 *   bottom edge when it is taller than the window (the intro, or any card on a
 *   short screen).
 * - It sinks a card back while the next one covers it: smaller, darker,
 *   rounder, as a function of scroll position alone, so it scrubs both ways
 *   and stops when the visitor does.
 * - It brings a covered card back when the keyboard lands in it (Shift+Tab,
 *   a screen reader) or a link points into it, since the browser sees a stuck
 *   card as already on screen.
 * - A sticky card only sticks inside its own container, so where the next
 *   card is in another one (the landing's <main>, then its <footer>, kept
 *   apart for their landmarks) the first container gets a tail as tall as
 *   that card (`--pv-stack-tail`, drawn by landing.css) and the card is
 *   pulled up over it: the last card in <main> stays put while the footer
 *   slides over it.
 *
 * The cards follow one another in the flow, so each one's place on the page is
 * the sum of the heights before it. A stuck card's own box cannot give that.
 * `still` (reduced motion) keeps the stack and drops the sinking.
 */
export function useCardStack(root: RefObject<HTMLElement>, still: boolean) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;

    let cards: HTMLElement[] = [];
    let tops: number[] = [];
    let heights: number[] = [];
    let cover: number[] = [];
    let header = 0;
    let vh = 0;
    let raf = 0;

    const layout = () => {
      cards = [...page.querySelectorAll<HTMLElement>('[data-card]')];
      header = page.querySelector('header')?.offsetHeight ?? 0;
      vh = window.innerHeight;
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        const box = card.parentElement;
        if (!next || !box || next.parentElement === box) return;
        const tail = next.offsetHeight;
        box.style.setProperty('--pv-stack-tail', `${tail}px`);
        next.style.marginTop = `${-tail}px`;
      });
      /* The first card opens its container, which is never stuck itself. */
      let y = (cards[0]?.parentElement?.getBoundingClientRect().top ?? 0) + window.scrollY;
      tops = [];
      heights = [];
      for (const card of cards) {
        const h = card.offsetHeight;
        const pin = Math.min(header, vh - h);
        card.style.top = `${pin}px`;
        card.style.transformOrigin = `50% ${(header - pin + ORIGIN * (vh - header)).toFixed(0)}px`;
        tops.push(y);
        heights.push(h);
        y += h;
      }
      cover = cards.map(() => -1);
    };

    /* Reads scrollY once, writes only the cards whose cover changed. */
    const frame = () => {
      raf = 0;
      const sy = window.scrollY;
      for (let i = 0; i < cards.length; i++) {
        const next = i + 1 < cards.length ? tops[i + 1] - sy : vh;
        const c = still ? 0 : clamp01((vh - next) / (vh - header));
        if (c === cover[i]) continue;
        cover[i] = c;
        const { style } = cards[i];
        if (c === 0) {
          style.transform = '';
          style.filter = '';
          style.borderRadius = '';
        } else {
          style.transform = `scale(${(1 - SINK.scale * c).toFixed(4)})`;
          style.filter = `brightness(${(1 - SINK.dim * c).toFixed(3)})`;
          style.borderRadius = `${(SINK.radius * c).toFixed(1)}px`;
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
      const want = tops[i] + within - header - (vh - header) / 3;
      const top = Math.min(Math.max(want, tops[i] - header), tops[i] + heights[i] - vh);
      window.scrollTo({ top, behavior: 'instant' });
    };

    /* A link to a section: to where its card arrives, top under the header (smooth unless reduced motion, per base.css). */
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const id = link?.hash.slice(1);
      const card = id ? document.getElementById(id)?.closest<HTMLElement>('[data-card]') : null;
      const i = card ? cards.indexOf(card) : -1;
      if (i < 0 || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      window.history.pushState(null, '', `#${id}`);
      window.scrollTo({ top: tops[i] - header });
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
        Object.assign(card.style, { top: '', marginTop: '', transform: '', filter: '', borderRadius: '', transformOrigin: '' });
        card.parentElement?.style.removeProperty('--pv-stack-tail');
      }
    };
  }, [root, still]);
}
