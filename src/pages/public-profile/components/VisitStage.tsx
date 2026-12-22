import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@routes/paths';
import type { PublicProfileDto } from '@typings/profileApi';
import { useSerif } from '@app/hooks/useSerif';
import { cssVars } from '@app/lib/ui/cssVars';
import { useVisit, type VisitRefs } from '../hooks/useVisit';
import { PlaceView } from '../places/PlaceView';
import { CaptionLine } from './CaptionLine';
import { Spark } from './Spark';

/**
 * The visitor's page: the landing's valley at night, with the orb its only light.
 *
 * There is nothing to read and nowhere to type. The visitor takes the orb to a
 * light and that thing opens, or holds it and talks; left alone, it leads.
 */
export function VisitStage({ profile }: { profile: PublicProfileDto }) {
  const root = useRef<HTMLDivElement>(null);
  const valley = useRef<HTMLCanvasElement>(null);
  const orb = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const refs = useMemo<VisitRefs>(() => ({ root, valley, orb, handle }), []);
  useSerif();
  const visit = useVisit(profile, refs);
  const { mode, place, lights, seen } = visit;
  const name = profile.identity.name || profile.username;
  const wandering = mode === 'home' || mode === 'place';

  return (
    <div className="pv-visit" ref={root} data-mode={mode} data-ready={visit.ready || undefined} data-ground="ink">
      <canvas className="pv-visit-valley" ref={valley} aria-hidden="true" onClick={visit.pressEmpty} />

      <h1 className="pv-visit-name" style={cssVars({ '--pv-chars': Math.max(name.length, 6), '--pv-word': Math.max(...name.split(/\s+/).map((word) => word.length)) })}>{name}</h1>

      <main className="pv-place" data-kind={place?.kind} data-open={place ? 'true' : undefined} onClick={(event) => { if (event.target === event.currentTarget) visit.pressEmpty(); }}>
        {place ? <PlaceView key={place.id} place={place} spot={visit.spot} onAsk={visit.ask} onOpen={visit.openPlace} onLeave={visit.leave} /> : null}
      </main>

      <nav aria-label={`What to see of ${name}`}>
        {lights.map((light) => (
          <button
            key={light.id}
            type="button"
            className="pv-light pv-focusable"
            data-light={light.id}
            data-target={(wandering && light !== place) || undefined}
            data-here={light === place || undefined}
            data-seen={seen.has(light.id) || undefined}
            tabIndex={wandering && light !== place ? 0 : -1}
            onClick={() => visit.openPlace(light.id)}
          >
            <Spark /><span>{light.name}</span>
          </button>
        ))}
      </nav>

      <CaptionLine caption={visit.caption} live={visit.inCall} />

      {/* Said before the microphone can ever be on (agent decision 0009). */}
      <p className="pv-visit-fine">
        {visit.canTalk ? `${profile.agentName} is an AI. It hears you only while you hold it, and nothing you say is kept.` : `${profile.agentName} is an AI.`}
      </p>
      {mode === 'end' ? <Link className="pv-visit-own pv-focusable" to={ROUTES.SIGNUP}>Make a light of your own</Link> : null}
      {visit.inCall ? <button type="button" className="pv-visit-end pv-focusable" onClick={visit.hangUp}>End the call</button> : null}

      <canvas className="pv-visit-orb" ref={orb} aria-hidden="true" />
      <button
        type="button"
        className="pv-visit-handle"
        ref={handle}
        aria-label={mode === 'arrive' ? `${profile.agentName}, an AI that speaks for ${name}. Press to begin.` : `${profile.agentName}. Press Enter to go on${visit.canTalk ? ', or hold Space to talk' : ''}.`}
      />
    </div>
  );
}
