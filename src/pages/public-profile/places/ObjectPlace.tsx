import { useState } from 'react';
import { Icon } from '@shared-components/ui';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { cssVars } from '@app/lib/ui/cssVars';
import { Spark } from '../components/Spark';
import type { PlaceActions, PlaceOf } from './PlaceView';
import { PlaceTitle } from './PlaceTitle';

/** Pictures either side of the front one; any more wait behind these. */
const BESIDE = 1;

/**
 * A work, or a gallery: its real pictures standing in the dark, lit from where
 * the orb is. A work with no pictures is its name and what came of it.
 */
export function ObjectPlace({ place, spot, onAsk }: { place: PlaceOf<'object'> } & PlaceActions) {
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const pictures = place.pictures.filter((picture) => !broken.has(picture.key));
  const asked = pictures.findIndex((picture) => picture.key === spot || picture.marks.some((mark) => mark.key === spot));
  const [last, setLast] = useState(0);
  // A spot that is not a picture leaves the last one in front.
  if (asked >= 0 && asked !== last) setLast(asked);
  const front = Math.min(asked >= 0 ? asked : last, Math.max(pictures.length - 1, 0));

  const link = place.href ? (
    <a className="pv-place-link pv-focusable" data-target data-spot="link" href={place.href} target="_blank" rel="noopener noreferrer">
      Open {place.name}<Icon name="external" size="sm" />
    </a>
  ) : null;

  if (pictures.length === 0) {
    return (
      <div className="pv-place-plain">
        <PlaceTitle sole>{place.name}</PlaceTitle>
        {place.points.length > 0 ? (
          <ul className="pv-points">
            {place.points.map((point) => (
              <li key={point.key}>
                <button type="button" className="pv-point pv-focusable" data-target data-spot={point.key} data-beside="corner" data-told={spot === point.key || undefined} onClick={() => onAsk(point.key)}>
                  <Spark />{point.text}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {link}
      </div>
    );
  }

  return (
    <>
      <PlaceTitle>{place.name}</PlaceTitle>
      <div className="pv-pictures">
        {pictures.map((picture, i) => {
          const offset = i - front;
          const inFront = offset === 0;
          return (
            <div key={picture.key} className="pv-picture" data-lit data-front={inFront || undefined} data-hidden={Math.abs(offset) > BESIDE || undefined} data-side={offset < 0 ? 'left' : offset > 0 ? 'right' : undefined}>
              <button type="button" className="pv-picture-frame pv-focusable" data-target={Math.abs(offset) <= BESIDE || undefined} data-spot={picture.key} data-beside="corner" tabIndex={Math.abs(offset) > BESIDE ? -1 : undefined} onClick={() => onAsk(picture.key)}>
                <img src={mediaUrl(picture.url, 'l')} alt={picture.alt} draggable={false} onError={() => setBroken((was) => new Set(was).add(picture.key))} />
              </button>
              {inFront ? picture.marks.map((mark) => (
                <button
                  key={mark.key}
                  type="button"
                  className="pv-mark-area pv-focusable"
                  data-target
                  data-spot={mark.key}
                  data-beside="corner"
                  data-told={spot === mark.key || undefined}
                  aria-label={mark.label}
                  style={cssVars({ '--pv-x': mark.x, '--pv-y': mark.y, '--pv-w': mark.w, '--pv-h': mark.h })}
                  onClick={() => onAsk(mark.key)}
                />
              )) : null}
            </div>
          );
        })}
      </div>
      {link}
    </>
  );
}
