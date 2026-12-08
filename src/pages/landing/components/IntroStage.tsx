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

/* The hero panel the valley shrinks into: below the header, inset by --pv-s-16, --pv-r-sm corners. */
const PANEL = { side: 16, bottom: 16, radius: 8 };

interface IntroStageProps {
  /** The page's orb; the intro wakes it from dormant as it rises, then leaves it to the page. */
  orb: OrbHandle;
  /** The orb has risen: the page may join the voice room. Called once. */
  onAwake: () => void;
  /** The header's right side once the intro hands off (Sign in, Create your agent). */
  nav: ReactNode;
  /** Under the orb in the hero (Talk, Create your agent, the consent line). */
  actions: ReactNode;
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
export function IntroStage({ orb, onAwake, nav, actions }: IntroStageProps) {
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

  /* Frame scale and offsets, the headline's box height and the header's height, in CSS px. */
  const geo = useRef({ s: 1, headH: 0, top: 0 });
  const pRef = useRef(0);
  const awakeRef = useRef(false);
  const [orbSize, setOrbSize] = useState(0);

  const orbLatest = useRef(orb);
  orbLatest.current = orb;
  const onAwakeLatest = useRef(onAwake);
  onAwakeLatest.current = onAwake;

  const apply = useCallback((p: number) => {
    pRef.current = p;
    const f = introFrame(p);
    const { s, headH, top } = geo.current;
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
        `inset(${(top * k).toFixed(1)}px ${(PANEL.side * k).toFixed(1)}px ${(PANEL.bottom * k).toFixed(1)}px ` +
        `${(PANEL.side * k).toFixed(1)}px round ${(PANEL.radius * k).toFixed(1)}px)`;
    }

    if (headerRef.current) {
      if (f.day < 0.5) headerRef.current.dataset.ground = 'ink';
      else delete headerRef.current.dataset.ground;
    }
    reveal(navRef.current, f.land);
    reveal(actionsRef.current, f.land);
    reveal(skipRef.current, f.intro);
    if (hintRef.current) hintRef.current.style.opacity = f.hint.toFixed(3);

    /* Dormant until it has risen; from then on the page (its voice room) drives the orb. */
    if (!awakeRef.current) {
      if (f.orb.awake) {
        awakeRef.current = true;
        orbLatest.current.setIdle();
        onAwakeLatest.current();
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

      const headH = HEAD.h * HEAD.end * s;
      if (headRef.current) Object.assign(headRef.current.style, { fontSize: `${HEAD.base * HEAD.end * s}px`, height: `${headH}px` });

      /* Rendered at its largest; the frame scales it down with a transform. */
      const size = Math.round((ORB.d2 * s) / DISC_RATIO);
      setOrbSize(size);
      if (orbRef.current) Object.assign(orbRef.current.style, { left: `${FRAME.cx * s - size / 2}px`, top: `${-size / 2}px` });

      if (actionsRef.current) actionsRef.current.style.top = `${oy + ACTIONS_Y * s}px`;
      geo.current = { s, headH, top: headerRef.current?.offsetHeight ?? 0 };
      apply(pRef.current);
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [apply]);

  const { skip } = useIntroProgress(introRef, stageRef, apply);
  const skipOnFocus = useCallback(() => {
    if (pRef.current < 1) skip();
  }, [skip]);

  return (
    <div className="pv-intro" ref={introRef}>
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
              {HEADLINE[0]}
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
          <span className="pv-intro-skip" ref={skipRef}>
            <Button variant="ghost" onClick={skip}>{NAV.skip}</Button>
          </span>
          <div className="pv-landing-header-actions" ref={navRef} onFocusCapture={skipOnFocus}>
            {nav}
          </div>
        </header>

        <div className="pv-intro-actions" ref={actionsRef} onFocusCapture={skipOnFocus}>
          {actions}
        </div>

        <p className="pv-intro-hint" ref={hintRef} aria-hidden="true">{NAV.hint}</p>
      </div>
    </div>
  );
}
