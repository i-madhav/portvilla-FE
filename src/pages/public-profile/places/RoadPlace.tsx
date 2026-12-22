import { useMediaQuery } from '@app/hooks/useMediaQuery';
import { cssVars } from '@app/lib/ui/cssVars';
import { Spark } from '../components/Spark';
import { roadPath, roadPoints } from '../lib/road';
import type { PlaceActions, PlaceOf } from './PlaceView';

/** A line of stars, oldest first, that lights as the orb travels it. */
export function RoadPlace({ place, spot, onAsk }: { place: PlaceOf<'road'> } & PlaceActions) {
  const tall = useMediaQuery('(max-width: 719px), (max-aspect-ratio: 1 / 1)');
  const points = roadPoints(place.stops.length, tall);
  const reached = place.stops.findIndex((stop) => stop.key === spot);
  const path = roadPath(points, tall);
  const [x, y] = points[reached] ?? points[0];

  return (
    <div className="pv-road" style={cssVars({ '--pv-reached': reached < 0 ? 0 : tall ? 100 - y : x })}>
      <h2 className="pv-sr">{place.name}</h2>
      <svg className="pv-road-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={path} />
        <path className="pv-road-lit" d={path} />
      </svg>
      <ol>
        {place.stops.map((stop, i) => (
          <li key={stop.key} style={cssVars({ '--pv-x': points[i][0], '--pv-y': points[i][1] })} data-end={i === place.stops.length - 1 || undefined} data-right={points[i][0] >= 50 || undefined}>
            <button type="button" className="pv-stop pv-focusable" data-target data-spot={stop.key} data-beside="on" data-reached={i <= reached || undefined} onClick={() => onAsk(stop.key)}>
              <Spark />
              <span className="pv-stop-words"><b>{stop.when}</b>{stop.label ? <span>{stop.label}</span> : null}{stop.note ? <small>{stop.note}</small> : null}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
