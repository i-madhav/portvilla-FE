import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Brand, Button } from '@app/shared-components/ui';
import type { OrbHandle } from '@app/hooks/useOrbState';
import { useIntroProgress } from '../hooks/useIntroProgress';
import { ACTIONS_Y, FRAME, HEAD, LAYER_COUNT, ORB, introFrame } from '../lib/introFrame';
import { DISC_RATIO } from '../lib/orbRenderer';
import { HEADLINE, NAV } from '../lib/copy';
import { AgentOrb } from './AgentOrb';

/* Recoloured scene layers, back to front (launch 1.6, step 1); their paint order is in landing.css. */
const LAYERS = Array.from({ length: LAYER_COUNT }, (_, i) => `/scene/l${i + 1}.webp`);

/* Light layers are drawn at this half-size (frame units) and scaled to the glow they show. */
const LIGHT_R = 300;

/* The hero panel the valley shrinks into: below the header, inset by --pv-s-16 (--pv-s-8 on a phone), --pv-r-sm corners. */
const PANEL = { side: 16, bottom: 16, radius: 8 };
const PANEL_COMPACT = { side: 8, bottom: 8, radius: 8 };

/*
 * The phone hero (landing/mockup/LandingPhone.dc.html, a 374×760 panel), as
 * shares of the panel so short and tall phones both fit: headline top, orb
 * centre and the buttons' top as shares of its height; the orb's disc as a
 * share of its width; the headline's size at that width.
 */
const PHONE = { headTop: 40 / 760, orbY: 340 / 760, actionsTop: 470 / 760, disc: 180 / 374, width: 374, font: 38 };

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
}

type Styled = HTMLElement | null;

function move(el: Styled, transform: string, opacity?: number) {
  if (!el) return;
  el.style.transform = transform;
  if (opacity !== undefined) el.style.opacity = opacity.toFixed(3);
}

/* Faded-out controls stay in the accessibility tree; they just do not take the pointer. */
function reveal(el: Styled, amount: number) {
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
export function IntroStage({ orb, onAwake, nav, actions, still, compact }: IntroStageProps) {
  const introRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLImageElement | null)[]>([]);
  const skyRef = useRef<HTMLDivElement>(null);
  const raysRef = useRef<HTMLDivElement>(null);
  const mistRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const spillRef = useRef<HTMLDivElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLSpanElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  /*
   * Frame scale, the headline's box height and the header's height (CSS px),
   * the hero panel's insets, and on a phone where the orb and headline sit in
   * the hero instead of where the intro ends (frame units).
   */
  const geo = useRef<{
    s: number;
    headH: number;
    top: number;
    panel: typeof PANEL;
    phone: { orbY: number; orbD: number; headY: number } | null;
  }>({ s: 1, headH: 0, top: 0, panel: PANEL, phone: null });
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
    const f = introFrame(p);
    const { s, headH, top, panel, phone } = geo.current;
    if (phone) {
      f.orb.y = phone.orbY;
      f.orb.d = phone.orbD;
      f.glow = Math.max(phone.orbD, 110) * 3.4;
      f.head.y = phone.headY;
      f.head.scale = HEAD.end;
    }
    const px = (v: number) => `${(v * s).toFixed(1)}px`;
    const at = (y: number) => `translate3d(0,${px(y)},0)`;

    f.layers.forEach((layer, i) => move(layerRefs.current[i], `${at(layer.y)} scale(${layer.scale.toFixed(4)})`, layer.opacity));

    const orbAt = at(f.orb.y);
    move(skyRef.current, `${orbAt} scale(${(f.glow / LIGHT_R).toFixed(4)})`, f.lit);
    move(raysRef.current, `${orbAt} rotate(${f.rays.toFixed(2)}deg) scale(${((f.glow * 0.95) / LIGHT_R).toFixed(4)})`, 0.55 * f.rise);
    move(spillRef.current, `${orbAt} scale(${((f.glow * 1.6) / LIGHT_R).toFixed(4)})`, f.rise);
    move(haloRef.current, `${orbAt} scale(${((f.orb.d * 1.1) / LIGHT_R).toFixed(4)})`, f.lit);
    move(mistRef.current, at(f.tilt), f.lit);
    if (dimRef.current) dimRef.current.style.opacity = (0.5 * (1 - f.rise)).toFixed(3);
    move(vignetteRef.current, at(f.orb.y - FRAME.h / 2), f.rise);
    move(orbRef.current, `${orbAt} scale(${(f.orb.d / ORB.d2).toFixed(4)})`);
    if (orbRef.current) orbRef.current.style.zIndex = f.orb.front ? '95' : '15';
    if (haloRef.current) haloRef.current.style.zIndex = f.orb.front ? '94' : '14';

    move(
      headRef.current,
      `translate3d(0,${(f.head.y * s - headH / 2).toFixed(1)}px,0) scale(${(f.head.scale / HEAD.end).toFixed(4)})`,
      f.head.opacity,
    );

    if (sceneRef.current) {
      const k = f.frame;
      sceneRef.current.style.clipPath =
        `inset(${(top * k).toFixed(1)}px ${(panel.side * k).toFixed(1)}px ${(panel.bottom * k).toFixed(1)}px ` +
        `${(panel.side * k).toFixed(1)}px round ${(panel.radius * k).toFixed(1)}px)`;
    }

    if (headerRef.current) {
      if (f.day < 0.5) headerRef.current.dataset.ground = 'ink';
      else delete headerRef.current.dataset.ground;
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

      const light = { left: `${(FRAME.cx - LIGHT_R) * s}px`, top: `${-LIGHT_R * s}px`, width: `${2 * LIGHT_R * s}px`, height: `${2 * LIGHT_R * s}px` };
      for (const el of [skyRef.current, raysRef.current, spillRef.current, haloRef.current]) if (el) Object.assign(el.style, light);

      const top = headerRef.current?.offsetHeight ?? 0;
      const panel = compact ? PANEL_COMPACT : PANEL;
      const head = headRef.current;
      let headH = HEAD.h * HEAD.end * s;
      let phone: (typeof geo.current)['phone'] = null;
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
        const toFrame = (y: number) => (y - oy) / s;
        phone = {
          orbY: toFrame(top + PHONE.orbY * panelH),
          orbD: (PHONE.disc * panelW) / s,
          headY: toFrame(top + PHONE.headTop * panelH + headH / 2),
        };
        actionsTop = top + PHONE.actionsTop * panelH;
      } else if (head) {
        Object.assign(head.style, { fontSize: `${HEAD.base * HEAD.end * s}px`, height: `${headH}px`, left: '', right: '', width: '' });
      }

      /* Rendered at its largest; the frame scales it down with a transform. */
      const size = Math.round((ORB.d2 * s) / DISC_RATIO);
      setOrbSize(size);
      if (orbRef.current) Object.assign(orbRef.current.style, { left: `${FRAME.cx * s - size / 2}px`, top: `${-size / 2}px` });

      if (actionsRef.current) actionsRef.current.style.top = `${actionsTop}px`;
      geo.current = { s, headH, top, panel, phone };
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

  return (
    <div className="pv-intro" ref={introRef} data-still={still || compact || undefined} data-compact={compact || undefined}>
      <div className="pv-intro-stage" ref={stageRef}>
        <div className="pv-intro-scene" ref={sceneRef}>
          <div className="pv-intro-frame" ref={frameRef}>
            {LAYERS.map((src, i) => (
              <img
                key={src}
                ref={(el) => {
                  layerRefs.current[i] = el;
                  if (el?.complete && el.naturalWidth) el.dataset.loaded = '';
                }}
                className="pv-intro-layer"
                src={src}
                alt=""
                decoding="async"
                draggable={false}
                onLoad={(e) => { e.currentTarget.dataset.loaded = ''; }}
              />
            ))}
            <div className="pv-intro-sky" ref={skyRef} aria-hidden="true" />
            <div className="pv-intro-rays" ref={raysRef} aria-hidden="true" />
            <div className="pv-intro-mist" ref={mistRef} aria-hidden="true" />
            <div className="pv-intro-halo" ref={haloRef} aria-hidden="true" />
            <div className="pv-intro-dim" ref={dimRef} aria-hidden="true" />
            <div className="pv-intro-spill" ref={spillRef} aria-hidden="true" />
            <div className="pv-intro-vignette" ref={vignetteRef} aria-hidden="true" />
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

        <header className="pv-landing-header" ref={headerRef} data-ground="ink">
          <Brand />
          {/* Before the nav in the tab order: the first stop after the logo. */}
          {still || compact ? null : (
            <span className="pv-intro-skip" ref={skipRef}>
              <Button variant="ghost" onClick={skipToHero}>{NAV.skip}</Button>
            </span>
          )}
          <div className="pv-landing-header-actions" ref={navRef} onFocusCapture={skipOnFocus}>
            {nav}
          </div>
        </header>

        <div className="pv-intro-actions" ref={actionsRef} onFocusCapture={skipOnFocus}>
          {actions}
        </div>

        {still || compact ? null : <p className="pv-intro-hint" ref={hintRef} aria-hidden="true">{NAV.hint}</p>}
      </div>
    </div>
  );
}
