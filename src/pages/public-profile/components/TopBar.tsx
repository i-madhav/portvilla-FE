import { useEffect, useRef } from 'react';
import { Icon } from '@shared-components/ui';
import type { Visit } from '../hooks/useVisit';
import { EXPLORE, GET_IN_TOUCH, GUIDE_ME } from '../lib/script';
import { Spark } from './Spark';

/** Everything there is to steer with, in one line across the top: who leads, every topic, and the call. */
export function TopBar({ visit, owner }: { visit: Visit; owner: string }) {
  const { mode, place, lights, seen, guided } = visit;
  const topics = useRef<HTMLDivElement>(null);
  const here = place?.id;

  // On a phone the row is wider than the screen; the topic being told is brought to the middle.
  useEffect(() => {
    const row = topics.current;
    const at = here && row?.querySelector<HTMLElement>(`[data-light="${CSS.escape(here)}"]`);
    if (row && at) row.scrollTo({ left: at.offsetLeft - (row.clientWidth - at.offsetWidth) / 2, behavior: 'smooth' });
  }, [here]);

  if (mode === 'arrive' || mode === 'end') return null;
  return (
    <header className="pv-topbar-visit">
      <div className="pv-lead" role="group" aria-label="Who leads">
        <button type="button" className="pv-focusable" aria-pressed={guided} onClick={() => { if (!guided) visit.choose(true); }}>{GUIDE_ME}</button>
        <button type="button" className="pv-focusable" aria-pressed={!guided} onClick={() => { if (guided) visit.choose(false); }}>{EXPLORE}</button>
      </div>
      <nav className="pv-topics" ref={topics} aria-label={`What to see of ${owner}`}>
        {lights.map((light) => (
          <button
            key={light.id}
            type="button"
            className="pv-light pv-focusable"
            data-light={light.id}
            data-target={light !== place || undefined}
            data-seen={seen.has(light.id) || undefined}
            aria-current={light === place ? 'true' : undefined}
            onClick={() => visit.openPlace(light.id)}
          >
            <Spark /><span>{light.name}</span>
          </button>
        ))}
      </nav>
      <div className="pv-call">
        {visit.inCall ? (
          <>
            <button
              type="button"
              className="pv-call-mic pv-focusable"
              aria-label={visit.micOn ? 'Mute your microphone' : 'Turn on your microphone'}
              title={visit.micOn ? 'Mute' : 'Turn on microphone'}
              data-off={!visit.micOn || undefined}
              onClick={() => visit.setMic(!visit.micOn)}
            >
              <Icon name={visit.micOn ? 'mic' : 'mic-off'} />
            </button>
            <button type="button" className="pv-visit-end pv-focusable" onClick={visit.hangUp}>End the call</button>
          </>
        ) : visit.contact ? (
          <button type="button" className="pv-visit-end pv-focusable" onClick={visit.contact}>{GET_IN_TOUCH}</button>
        ) : visit.canTalk ? (
          <button type="button" className="pv-visit-end pv-focusable" disabled={visit.waking} onClick={visit.talk}><Icon name="mic" size="sm" />Talk</button>
        ) : null}
      </div>
    </header>
  );
}
