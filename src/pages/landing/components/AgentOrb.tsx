import { useEffect, useRef, useState } from 'react';
import type { OrbHandle } from '@app/hooks/useOrbState';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import { createOrbRenderer, mockAmplitude, type OrbRenderer } from '@app/lib/orb/orbRenderer';

interface AgentOrbProps {
  /** Square size in CSS pixels: the largest the orb is shown. Scale it down with a transform. */
  size: number;
  /** Its state: `useOrbState` for the page's own orb, or one set once for a decorative orb. */
  handle: OrbHandle;
  className?: string;
}

/* Below this the agent's real amplitude is treated as silence. */
const SILENT = 0.02;

/**
 * The agent orb: the owner's 2D orb shader (`lib/orb/orb2dShaders.ts`) in its
 * own small WebGL canvas, so it can sit anywhere in the page's layout.
 *
 * Scale follows the handle's state (idle, listening, speaking, dormant) with
 * the same easing OrbCore2D used. While speaking it shows the agent's real
 * amplitude, or a mock waveform when there is none. Under reduced motion it
 * holds a still frame. Without WebGL, or if the context is lost, a plain disc
 * stands in.
 *
 * It draws only while it can be seen: on screen, and its card not covered by
 * the next one (useCardStack marks that card `data-covered`; a stuck card
 * stays on screen as far as the browser can tell). Otherwise no frame is
 * requested at all, so a page of stacked cards runs one orb, not three.
 */
export function AgentOrb({ size, handle, className }: AgentOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<OrbRenderer | null>(null);
  /* Read once when the renderer is built; later sizes resize its buffer (the effect below), they do not rebuild it. */
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  /* The refs are stable; the handle object itself is new on every render of its owner. */
  const { stateRef, targetScaleRef, amplitudeRef } = handle;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = createOrbRenderer(canvas);
    if (!renderer) {
      setFailed(true);
      return;
    }
    rendererRef.current = renderer;
    renderer.resize(sizeRef.current);

    const card = canvas.closest<HTMLElement>('[data-card]');
    let onScreen = false;
    let time = 0;
    let amplitude = 0;
    let scale = targetScaleRef.current;
    let last = 0;
    let raf = 0;

    const seen = () => onScreen && !card?.hasAttribute('data-covered');

    const frame = (now: number) => {
      if (!seen()) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduced) time += delta;

      if (stateRef.current === 'speaking') {
        const real = amplitudeRef.current;
        amplitude = real >= SILENT ? real : reduced ? 0 : mockAmplitude(time);
      } else {
        amplitude *= 0.9;
      }

      const target = targetScaleRef.current;
      scale = reduced ? target : scale + (target - scale) * (1 - Math.pow(0.001, delta * 2));
      renderer.draw(time, amplitude, scale);
    };
    const wake = () => {
      if (raf || !seen()) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    visibility.observe(canvas);
    const covering = new MutationObserver(wake);
    if (card) covering.observe(card, { attributes: true, attributeFilter: ['data-covered'] });
    const onLost = () => setFailed(true);
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      cancelAnimationFrame(raf);
      visibility.disconnect();
      covering.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [stateRef, targetScaleRef, amplitudeRef, reduced]);

  useEffect(() => {
    rendererRef.current?.resize(size);
  }, [size]);

  return (
    <span className={className ? `pv-orb ${className}` : 'pv-orb'} style={{ width: size, height: size }} aria-hidden="true">
      {failed ? <span className="pv-orb-fallback" /> : <canvas ref={canvasRef} />}
    </span>
  );
}
