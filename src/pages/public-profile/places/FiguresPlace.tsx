import { Icon } from '@shared-components/ui';
import { cssVars } from '@app/lib/ui/cssVars';
import { Spark } from '../components/Spark';
import type { PlaceActions, PlaceOf } from './PlaceView';

const TEN = Array.from({ length: 10 }, (_, i) => i);

/** One number or price at a time, as large as the night allows. A share of ten is ten lights. */
export function FiguresPlace({ place, spot, onAsk }: { place: PlaceOf<'figures'> } & PlaceActions) {
  const shown = place.figures.find((figure) => figure.key === spot) ?? place.figures[0];
  const others = place.figures.filter((figure) => figure !== shown);

  return (
    <div className="pv-figures">
      <div className="pv-figure" key={shown.key} data-spot={shown.key} data-beside="corner">
        <p className="pv-figure-value" style={cssVars({ '--pv-chars': Math.max(shown.value.length, 2) })}>{shown.value}</p>
        {shown.label ? <p className="pv-figure-label">{shown.label}</p> : null}
        {shown.details.length > 0 ? <ul className="pv-figure-details">{shown.details.map((detail) => <li key={detail}>{detail}</li>)}</ul> : null}
        {shown.href ? <a className="pv-place-link pv-focusable" data-inline data-target href={shown.href} target="_blank" rel="noopener noreferrer">Have a look<Icon name="external" size="sm" /></a> : null}
      </div>
      {shown.outOfTen !== null ? (
        <div className="pv-ten" aria-hidden="true">
          {TEN.map((i) => <span key={i} data-on={i < (shown.outOfTen ?? 0) || undefined} style={cssVars({ '--pv-i': i })}><Spark /></span>)}
        </div>
      ) : null}
      {others.length > 0 ? (
        <ul className="pv-figure-others">
          {others.map((figure) => (
            <li key={figure.key}>
              <button type="button" className="pv-figure-other pv-focusable" data-target data-lit onClick={() => onAsk(figure.key)}>
                <b>{figure.value}</b><span>{figure.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
