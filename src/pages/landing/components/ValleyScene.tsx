import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { FRAME, introFrame } from '../lib/introFrame';
import { emptyValley, paintValley, sizeValley } from '../lib/valley';
import { ValleyLayers } from './ValleyLayers';

interface ValleySceneProps {
  /** The intro's progress to freeze at: 0 before dawn, 0.62 fully lit (the canvas's `Scene` board). */
  p: number;
  /** Extra zoom over a cover fit. */
  zoom?: number;
  /** Where the frame sits vertically when it overflows: 0 top, 1 bottom. */
  anchorY?: number;
  /** Drawn centred on the light, where the intro's orb would be. */
  children?: ReactNode;
}

/**
 * A still of the intro's valley, cover-fitted to its parent (which it fills).
 * Painted once per size from the same `introFrame` math as the intro, so the
 * sections' art matches the hero. Decorative.
 */
export function ValleyScene({ p, zoom = 1, anchorY = 0.5, children }: ValleySceneProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const els = useRef(emptyValley());

  useLayoutEffect(() => {
    const box = boxRef.current;
    const frame = frameRef.current;
    if (!box || !frame) return;
    const f = introFrame(p);
    const layout = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      const s = Math.max(w / FRAME.w, h / FRAME.h) * zoom;
      Object.assign(frame.style, {
        left: `${(w - FRAME.w * s) / 2}px`,
        top: `${(h - FRAME.h * s) * anchorY}px`,
        width: `${FRAME.w * s}px`,
        height: `${FRAME.h * s}px`,
      });
      sizeValley(els.current, s);
      paintValley(els.current, f, s);
      if (lightRef.current) Object.assign(lightRef.current.style, { left: `${FRAME.cx * s}px`, top: `${f.orb.y * s}px` });
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(box);
    return () => observer.disconnect();
  }, [p, zoom, anchorY]);

  return (
    <div className="pv-valley" ref={boxRef} aria-hidden="true">
      <div className="pv-valley-frame" ref={frameRef}>
        <ValleyLayers els={els} />
        {children ? <div className="pv-valley-light" ref={lightRef}>{children}</div> : null}
      </div>
    </div>
  );
}
