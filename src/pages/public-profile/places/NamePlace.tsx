import type { PlaceOf } from './PlaceView';
import { PlaceTitle } from './PlaceTitle';

/** Who this is about, when the agent is asked. */
export function NamePlace({ place }: { place: PlaceOf<'name'> }) {
  return (
    <div className="pv-place-plain">
      <PlaceTitle sole>{place.name}</PlaceTitle>
      {place.tagline ? <p className="pv-name-tagline">{place.tagline}</p> : null}
      {place.facts.length > 0 ? <p className="pv-name-facts">{place.facts.join('  ·  ')}</p> : null}
    </div>
  );
}
