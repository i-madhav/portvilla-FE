import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Brand, Button } from '@app/shared-components/ui';
import type { OrbHandle } from '@app/hooks/useOrbState';
import { useIntroProgress } from '../hooks/useIntroProgress';
import { ACTIONS_Y, FRAME, HEAD, HERO, ORB, introFrame, type HeroPlace } from '../lib/introFrame';
import { DISC_RATIO } from '@app/lib/orb/orbRenderer';
import { emptyValley, move, paintValley, sizeValley } from '../lib/valley';
import { HEADLINE, NAV } from '../lib/copy';
import { AgentOrb } from './AgentOrb';
import { ValleyLayers } from './ValleyLayers';

/* The hero panel the valley shrinks into: inset by --pv-s-16 (--pv-s-8 on a phone), --pv-r-sm corners. The header floats over its top. */
const PANEL = { side: 16, bottom: 16, radius: 8 };
const PANEL_COMPACT = { side: 8, bottom: 8, radius: 8 };

/*
 * The phone hero (landing/mockup/LandingPhone.dc.html, a 374×760 panel), as
 * shares of the panel so short and tall phones both fit: headline top, orb
 * centre and the buttons' top as shares of its height; the orb's disc as a
 * share of its width; the headline's size at that width.
 */
const PHONE = { headTop: 40 / 760, orbY: 340 / 760, actionsTop: 470 / 760, disc: 180 / 374, width: 374, font: 38 };

/* The headline's type scale is at most this times the window's width over the frame's. */
const HEAD_FIT = 1.2;

/*
 * The hero keeps at least this much room (CSS px) under the floating header
 * (--pv-s-64, --pv-s-48 on a phone: at the mockup's 24 the headline crowded
 * the pill) and above the panel's bottom edge (--pv-s-24).
 */
const HERO_GAP = { top: 64, phoneTop: 48, bottom: 24 };

/* The hero's headline box, top edge, in frame units: the hero spans from here to the buttons' top (ACTIONS_Y). */
const HERO_TOP = HERO.headY - (HEAD.h * HEAD.end) / 2;

interface IntroStageProps {
  /** The page's orb; the intro wakes it from dormant as it rises, then leaves it to the page. */
  orb: OrbHandle;
  /** The orb has risen in the intro: the page may join the voice room. Called once, never in still mode. */
  onAwake: () => void;
  /** The header's right side once the intro hands off (Sign in, Create your agent). */
  nav: ReactNode;
  /** Under the orb in the hero (Talk, Create your agent, the consent line). */
  actions: ReactNode;
  /** No intro: the stage is the hero from the first frame (reduced motion, phones). */
  still: boolean;
  /** The phone hero layout. Implies `still`. */
  compact: boolean;
  /** The rest of the page's main content, after the hero. */
  children?: ReactNode;
}

/* Faded-out controls stay in the accessibility tree; they just do not take the pointer. */
function reveal(el: HTMLElement | null, amount: number) {
  if (!el) return;
  el.style.opacity = amount.toFixed(3);
  el.style.pointerEvents = amount > 0.5 ? 'auto' : 'none';
}

/**
 * The scroll intro, which ends as the landing's hero.
 *
 * The valley's layers, its light, the headline and the orb all live in one
 * frame, scaled to cover the viewport and driven by `introFrame(p)`. At the
 * end the scene's clip shrinks into the hero panel and the header and hero
 * buttons fade in round it. Focusing a control that has not faded in yet
 * (Tab from the top of the page) skips to the end, so the keyboard is never
 * stuck behind the animation.
 */
export function IntroStage({ orb, onAwake, nav, actions, still, compact, children }: IntroStageProps) {
  const introRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const valley = useRef(emptyValley());
  const headRef = useRef<HTMLHeadingElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLSpanElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  /*
   * Frame scale, the headline's box height (CSS px), the hero panel's insets,
   * and where the hero's orb and headline settle, fitted to the window (frame
   * units).
   */
  const geo = useRef<{ s: number; headH: number; panel: typeof PANEL; hero: HeroPlace }>({
    s: 1,
    headH: 0,
    panel: PANEL,
    hero: HERO,
  });
  const pRef = useRef(0);
  const awakeRef = useRef(false);
  const [orbSize, setOrbSize] = useState(0);

  const orbLatest = useRef(orb);
  orbLatest.current = orb;
  const onAwakeLatest = useRef(onAwake);
  onAwakeLatest.current = onAwake;
  const stillLatest = useRef(still || compact);
  stillLatest.current = still || compact;

  const apply = useCallback((p: number) => {
    pRef.current = p;
    const { s, headH, panel, hero } = geo.current;
    const f = introFrame(p, hero);
    paintValley(valley.current, f, s);
    move(orbRef.current, `translate3d(0,${(f.orb.y * s).toFixed(1)}px,0) scale(${(f.orb.d / ORB.d2).toFixed(4)})`);
    if (orbRef.current) orbRef.current.style.zIndex = f.orb.front ? '95' : '15';
    const { halo } = valley.current;
    if (halo) halo.style.zIndex = f.orb.front ? '94' : '14';

    move(
      headRef.current,
      `translate3d(0,${(f.head.y * s - headH / 2).toFixed(1)}px,0) scale(${(f.head.scale / HEAD.end).toFixed(4)})`,
      f.head.opacity,
    );

    if (sceneRef.current) {
      const k = f.frame;
      sceneRef.current.style.clipPath =
        `inset(${(panel.side * k).toFixed(1)}px ${(panel.side * k).toFixed(1)}px ${(panel.bottom * k).toFixed(1)}px ` +
        `${(panel.side * k).toFixed(1)}px round ${(panel.radius * k).toFixed(1)}px)`;
    }

    if (headerRef.current) {
      if (f.day < 0.5) headerRef.current.dataset.ground = 'ink';
      else delete headerRef.current.dataset.ground;
      /* Clear over the valley; paper as the hero forms, so the cards that follow pass under it. */
      headerRef.current.style.setProperty('--pv-header-solid', f.frame.toFixed(3));
    }
    reveal(navRef.current, f.land);
    reveal(actionsRef.current, f.land);
    reveal(skipRef.current, f.intro);
    // Faded out, Skip leaves the tab order so the keyboard never lands on it.
    if (skipRef.current) skipRef.current.style.visibility = f.intro > 0 ? '' : 'hidden';
    if (hintRef.current) hintRef.current.style.opacity = f.hint.toFixed(3);

    /*
     * Dormant until it has risen; from then on the page (its voice room) drives
     * the orb. Without the intro the visitor did not watch it rise, so the page
     * is not told: it joins the room when they press Talk.
     */
    if (!awakeRef.current) {
      if (f.orb.awake) {
        awakeRef.current = true;
        orbLatest.current.setIdle();
        if (!stillLatest.current) onAwakeLatest.current();
      } else {
        orbLatest.current.setDormant();
      }
    }
  }, []);

  /* Geometry: on mount and whenever the stage changes size. Runs before the progress hook's first frame. */
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const layout = () => {
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      const s = Math.max(vw / FRAME.w, vh / FRAME.h);
      const ox = (vw - FRAME.w * s) / 2;
      const oy = (vh - FRAME.h * s) / 2;
      const frame = frameRef.current;
      if (frame) Object.assign(frame.style, { left: `${ox}px`, top: `${oy}px`, width: `${FRAME.w * s}px`, height: `${FRAME.h * s}px` });

      sizeValley(valley.current, s);

      /* The hero's content starts under the floating header. */
      const top = headerRef.current?.getBoundingClientRect().bottom ?? 0;
      const panel = compact ? PANEL_COMPACT : PANEL;
      const head = headRef.current;
      const toFrame = (y: number) => (y - oy) / s;
      let headH = HEAD.h * HEAD.end * s;
      let hero = HERO;
      let actionsTop = oy + ACTIONS_Y * s;
      if (compact) {
        /* The headline wraps inside the panel at the mockup's size; everything else is placed by share of the panel. */
        const panelW = vw - 2 * panel.side;
        const panelH = vh - top - panel.bottom;
        if (head) {
          Object.assign(head.style, {
            fontSize: `${Math.min(PHONE.font, (panelW * PHONE.font) / PHONE.width)}px`,
            height: 'auto',
            left: `${panel.side - ox}px`,
            right: 'auto',
            width: `${panelW}px`,
          });
          headH = head.offsetHeight;
        }
        hero = {
          orbY: toFrame(top + PHONE.orbY * panelH),
          orbD: (PHONE.disc * panelW) / s,
          headY: toFrame(top + Math.max(HERO_GAP.phoneTop, PHONE.headTop * panelH) + headH / 2),
        };
        actionsTop = top + PHONE.actionsTop * panelH;
      } else {
        /*
         * Cover-fitting crops the frame: a tall window loses its sides, a wide
         * short one its top and bottom, where the headline and buttons sit
         * (the headline slid under the header on a 2000×860 window). So the
         * hero, headline top to buttons, is fitted on its own: at the frame's
         * scale where it fits, smaller where it does not (and the headline at
         * most HEAD_FIT of the width), in its mockup place where that is clear
         * of the header and the panel's edge, else moved just clear of them.
         */
        const actionsH = actionsRef.current?.offsetHeight ?? 0;
        const span = ACTIONS_Y - HERO_TOP;
        const lo = top + HERO_GAP.top;
        const room = vh - panel.bottom - HERO_GAP.bottom - lo - actionsH;
        const c = Math.max(0, Math.min(s, (HEAD_FIT * vw) / FRAME.w, room / span));
        const y0 = Math.max(lo, Math.min(oy + HERO_TOP * s, lo + room - span * c));
        const at = (y: number) => toFrame(y0 + (y - HERO_TOP) * c);
        hero = { orbY: at(HERO.orbY), orbD: (HERO.orbD * c) / s, headY: at(HERO.headY) };
        actionsTop = y0 + span * c;
        headH = HEAD.h * HEAD.end * c;
        if (head) Object.assign(head.style, { fontSize: `${HEAD.base * HEAD.end * c}px`, height: `${headH}px`, left: '', right: '', width: '' });
      }

      /* Rendered at its largest; the frame scales it down with a transform. */
      const size = Math.round((ORB.d2 * s) / DISC_RATIO);
      setOrbSize(size);
      if (orbRef.current) Object.assign(orbRef.current.style, { left: `${FRAME.cx * s - size / 2}px`, top: `${-size / 2}px` });

      if (actionsRef.current) actionsRef.current.style.top = `${actionsTop}px`;
      geo.current = { s, headH, panel, hero };
      apply(pRef.current);
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [apply, compact]);

  const { skip } = useIntroProgress(introRef, stageRef, apply, still || compact);
  const skipOnFocus = useCallback(() => {
    if (pRef.current < 1) skip();
  }, [skip]);
  /** Skip hides itself, so focus moves on to the hero's first button. */
  const skipToHero = useCallback(() => {
    skip();
    actionsRef.current?.querySelector<HTMLElement>('button, a')?.focus();
  }, [skip]);

  const stillAttr = still || compact || undefined;
  const compactAttr = compact || undefined;
  return (
    <>
      {/*
        The banner sits outside <main>, in a track as tall as the page: sticky
        in it, the header stays on top of the intro and of every card after it
        (landing.css).
      */}
      <div className="pv-landing-top" data-still={stillAttr} data-compact={compactAttr}>
        <header className="pv-landing-header" ref={headerRef} data-ground="ink">
          <Brand />
          {/* Before the nav in the tab order: the first stop after the logo. */}
          {still || compact ? null : (
            <span className="pv-intro-skip" ref={skipRef}>
              <Button variant="tertiary" onClick={skipToHero}>{NAV.skip}</Button>
            </span>
          )}
          <div className="pv-landing-header-actions" ref={navRef} onFocusCapture={skipOnFocus}>
            {nav}
          </div>
        </header>
      </div>

      <main className="pv-landing-main">
        {/* The first card of the stack (useCardStack): it pins at its own bottom edge, so the hero holds while the next card covers it. */}
        <div className="pv-intro" ref={introRef} data-card data-still={stillAttr} data-compact={compactAttr}>
          <div className="pv-intro-stage" ref={stageRef}>
            <div className="pv-intro-scene" ref={sceneRef}>
              <div className="pv-valley-frame" ref={frameRef}>
                <ValleyLayers els={valley} />
                <div className="pv-valley-halo" ref={(el) => { valley.current.halo = el; }} aria-hidden="true" />
                <h1 className="pv-intro-head" ref={headRef}>
                  {HEADLINE[0]}{' '}
                  <br />
                  {HEADLINE[1]}
                </h1>
                <div className="pv-intro-orb" ref={orbRef}>
                  {orbSize > 0 ? <AgentOrb size={orbSize} handle={orb} /> : null}
                </div>
              </div>
            </div>

            <div className="pv-intro-actions" ref={actionsRef} onFocusCapture={skipOnFocus}>
              {actions}
            </div>

            {still || compact ? null : <p className="pv-intro-hint" ref={hintRef} aria-hidden="true">{NAV.hint}</p>}
          </div>
        </div>
        {children}
      </main>
    </>
  );
}
