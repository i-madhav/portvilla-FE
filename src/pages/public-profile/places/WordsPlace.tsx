import { Icon } from '@shared-components/ui';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { cssVars } from '@app/lib/ui/cssVars';
import type { Word } from '../lib/places';
import type { PlaceActions, PlaceOf } from './PlaceView';

/** Names standing in the dark, each brighter as the orb comes near: skills, people, writing, more work. */
export function WordsPlace({ place, spot, onAsk, onOpen }: { place: PlaceOf<'words'> } & PlaceActions) {
  const longest = Math.max(...place.words.map((word) => word.text.length));
  return (
    <div className="pv-words" data-many={place.words.length > 6 || undefined} style={cssVars({ '--pv-chars': Math.max(longest, 8) })}>
      <h2 className="pv-words-title">{place.name}</h2>
      <ul>
        {place.words.map((word) => (
          <li key={word.key}>
            {word.href ? (
              <a className="pv-word pv-focusable" data-target data-lit data-beside="above" data-spot={word.key} data-told={spot === word.key || undefined} href={word.href} target="_blank" rel="noopener noreferrer"><WordFace word={word} /><Icon name="external" size="sm" /></a>
            ) : (
              <button type="button" className="pv-word pv-focusable" data-target data-lit data-beside="above" data-spot={word.key} data-told={spot === word.key || undefined} onClick={() => (word.opens ? onOpen(word.opens) : onAsk(word.key))}><WordFace word={word} /></button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function WordFace({ word }: { word: Word }) {
  const { showImage, onError } = useImageFallback(word.image);
  return (
    <>
      {showImage && word.image ? <img src={mediaUrl(word.image, 's')} alt="" draggable={false} onError={onError} /> : null}
      <span>{word.text}{word.note ? <small>{word.note}</small> : null}</span>
    </>
  );
}
