import { cssVars } from '@app/lib/ui/cssVars';
import { Spark } from '../components/Spark';
import type { PlaceActions, PlaceOf } from './PlaceView';

/** What someone said, in their words, coming up one word at a time. */
export function VoicesPlace({ place, spot, onAsk }: { place: PlaceOf<'voices'> } & PlaceActions) {
  const shown = place.quotes.find((quote) => quote.key === spot) ?? place.quotes[0];

  return (
    <div className="pv-voices">
      <figure key={shown.key} data-long={shown.text.length > 180 || undefined}>
        <blockquote className="pv-quote" data-spot={shown.key} data-beside="corner">
          {shown.text.split(/\s+/).map((word, i) => <span key={i} className="pv-caption-word" style={cssVars({ '--pv-i': i })}>{word}{' '}</span>)}
        </blockquote>
        <figcaption className="pv-quote-by"><b>{shown.author}</b>{shown.role ? <span>{shown.role}</span> : null}</figcaption>
      </figure>
      {place.quotes.length > 1 ? (
        <ul className="pv-quote-others">
          {place.quotes.map((quote) => (
            <li key={quote.key}>
              <button type="button" className="pv-quote-other pv-focusable" data-target aria-pressed={quote === shown} aria-label={`What ${quote.author} said`} onClick={() => onAsk(quote.key)}><Spark /></button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
