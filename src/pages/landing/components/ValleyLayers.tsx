import type { MutableRefObject } from 'react';
import { LAYERS, type ValleyEls } from '../lib/valley';

/**
 * The valley's image layers and light layers, placed inside a frame
 * (`.pv-valley-frame`) and painted by `paintValley`. Each image fades in as it
 * decodes. Purely decorative. The orb's halo is not here: whoever shows an
 * orb draws it (the intro paints it with the rest).
 */
export function ValleyLayers({ els }: { els: MutableRefObject<ValleyEls> }) {
  const set = <K extends Exclude<keyof ValleyEls, 'layers' | 'halo'>>(key: K) => (el: ValleyEls[K]) => {
    els.current[key] = el;
  };
  return (
    <>
      {LAYERS.map((src, i) => (
        <img
          key={src}
          ref={(el) => {
            els.current.layers[i] = el;
            if (el?.complete && el.naturalWidth) el.dataset.loaded = '';
          }}
          className="pv-valley-layer"
          src={src}
          alt=""
          aria-hidden="true"
          decoding="async"
          draggable={false}
          onLoad={(e) => { e.currentTarget.dataset.loaded = ''; }}
        />
      ))}
      <div className="pv-valley-sky" ref={set('sky')} aria-hidden="true" />
      <div className="pv-valley-rays" ref={set('rays')} aria-hidden="true" />
      <div className="pv-valley-mist" ref={set('mist')} aria-hidden="true" />
      <div className="pv-valley-dim" ref={set('dim')} aria-hidden="true" />
      <div className="pv-valley-spill" ref={set('spill')} aria-hidden="true" />
      <div className="pv-valley-vignette" ref={set('vignette')} aria-hidden="true" />
    </>
  );
}
