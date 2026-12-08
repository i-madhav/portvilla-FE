import { useEffect, useRef, useState } from 'react';
import type { OrbHandle } from '@app/hooks/useOrbState';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import { createOrbRenderer, mockAmplitude } from '../lib/orbRenderer';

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
 * amplitude, or a mock waveform when there is none. It stops drawing while off
 * screen; under reduced motion it holds a still frame. Without WebGL, or if the
 * context is lost, a plain disc stands in.
 */
export function AgentOrb({ size, handle, className }: AgentOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  /* The refs are stable; the handle object itself is new on every render of its owner. */
  const { stateRef, targetScaleRef, amplitudeRef } = handle;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = createOrbRenderer(canvas, size);
    if (!renderer) {
      setFailed(true);
      return;
    }

    let visible = true;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(canvas);
    const onLost = () => setFailed(true);
    canvas.addEventListener('webglcontextlost', onLost);

    let time = 0;
    let amplitude = 0;
    let scale = targetScaleRef.current;
    let last = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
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
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
    };
  }, [size, stateRef, targetScaleRef, amplitudeRef, reduced]);

  return (
    <span className={className ? `pv-orb ${className}` : 'pv-orb'} style={{ width: size, height: size }} aria-hidden="true">
      {failed ? <span className="pv-orb-fallback" /> : <canvas ref={canvasRef} />}
    </span>
  );
}
