import { useEffect, useState, type MutableRefObject } from 'react';
import { LAYERS } from '@app/lib/valley/layers';
import type { ValleyEls } from '../lib/valley';

/**
 * The valley's image layers and light layers, placed inside a frame
 * (`.pv-valley-frame`) and painted by `paintValley`. Purely decorative. The
 * orb's halo is not here: whoever shows an orb draws it (the intro paints it
 * with the rest).
 *
 * The scene shows whole or not at all: an ink cover sits over it until every
 * layer has decoded, then fades once. Layers popping in one by one, in network
 * order, flashed the sky on and off on a first visit.
 */
export function ValleyLayers({ els }: { els: MutableRefObject<ValleyEls> }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    /* A layer that fails to load still lets the rest show. */
    void Promise.allSettled(els.current.layers.map((img) => img?.decode())).then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, [els]);

  const set = <K extends Exclude<keyof ValleyEls, 'layers' | 'halo'>>(key: K) => (el: ValleyEls[K]) => {
    els.current[key] = el;
  };
  return (
    <>
      {LAYERS.map((src, i) => (
        <img
          key={src}
          ref={(el) => { els.current.layers[i] = el; }}
          className="pv-valley-layer"
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ))}
      <div className="pv-valley-sky" ref={set('sky')} aria-hidden="true" />
      <div className="pv-valley-rays" ref={set('rays')} aria-hidden="true" />
      <div className="pv-valley-mist" ref={set('mist')} aria-hidden="true" />
      <div className="pv-valley-dim" ref={set('dim')} aria-hidden="true" />
      <div className="pv-valley-spill" ref={set('spill')} aria-hidden="true" />
      <div className="pv-valley-vignette" ref={set('vignette')} aria-hidden="true" />
      <div className="pv-valley-cover" data-ready={ready || undefined} aria-hidden="true" />
    </>
  );
}
