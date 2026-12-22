import type { Caption } from '../hooks/useVisit';
import { cssVars } from '@app/lib/ui/cssVars';

/**
 * The one line of words on the page, there only while something is being said.
 * It is what a visitor who cannot hear the orb reads.
 *
 * Words arrive one after another. A live transcript grows, so words already up
 * keep their place and only new ones arrive; a line of its own starts afresh.
 */
export function CaptionLine({ caption, live }: { caption: Caption | null; live: boolean }) {
  return (
    <p className="pv-caption" data-who={caption?.who} role="status">
      {caption ? (
        <span key={live ? 'live' : caption.text}>
          {caption.text.split(/\s+/).map((word, i) => (
            <span key={i} className="pv-caption-word" style={live ? undefined : cssVars({ '--pv-i': i })}>{word}{' '}</span>
          ))}
        </span>
      ) : null}
    </p>
  );
}
