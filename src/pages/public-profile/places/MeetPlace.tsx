import type { PlaceActions, PlaceOf } from './PlaceView';

/** Rings the size of the orb. Setting it down in one follows it. */
export function MeetPlace({ place, onLeave }: { place: PlaceOf<'meet'> } & PlaceActions) {
  return (
    <div className="pv-meet">
      <h2 className="pv-sr">{place.name}</h2>
      <ul>
        {place.rings.map((ring) => (
          <li key={ring.key}>
            <a className="pv-ring-link pv-focusable" data-target href={ring.href} target="_blank" rel="noopener noreferrer" onClick={() => onLeave(ring.key)}>
              <i aria-hidden="true" /><span>{ring.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
