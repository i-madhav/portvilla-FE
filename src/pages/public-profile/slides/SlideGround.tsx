import { cssVars } from '@app/lib/ui/cssVars';
import { useCrossfade } from '../hooks/useCrossfade';
import { GROUND_FADE_MS } from '../lib/motion';
import { seeded } from '@app/lib/ui/seed';

/**
 * The slide's ambient layer: three violet-ramp fields drifting on paper.
 *
 * Where each field sits and where it starts its loop come from the slide id,
 * so every slide has its own ground and the same slide always has the same
 * one. The loops are the dashboard sand's `pv-orbit-*` ellipses on the shared
 * `--pv-t-orbit-*` periods (design guide §8.3: closed, linear, eight
 * waypoints, constant scale). A slide change crossfades the old ground out
 * under the new one over `--pv-t-settle`.
 */
export function SlideGround({ seed }: { seed: string }) {
  const layers = useCrossfade(seed, seed, GROUND_FADE_MS);

  return (
    <>
      {layers.map((layer) => {
        const v = seeded(layer.key, 9);
        return (
          <div
            key={layer.key}
            className="pv-ground"
            data-phase={layer.leaving ? 'leave' : 'enter'}
            aria-hidden="true"
            style={cssVars({
              '--pv-seed-0': v[0], '--pv-seed-1': v[1], '--pv-seed-2': v[2],
              '--pv-seed-3': v[3], '--pv-seed-4': v[4], '--pv-seed-5': v[5],
              '--pv-seed-6': v[6], '--pv-seed-7': v[7], '--pv-seed-8': v[8],
            })}
          >
            <span className="pv-ground-field" data-field="a" />
            <span className="pv-ground-field" data-field="b" />
            <span className="pv-ground-field" data-field="c" />
          </div>
        );
      })}
    </>
  );
}
