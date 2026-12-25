import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@routes/paths';
import type { PublicProfileDto } from '@typings/profileApi';
import { useSerif } from '@app/hooks/useSerif';
import { cssVars } from '@app/lib/ui/cssVars';
import { useVisit, type VisitRefs } from '../hooks/useVisit';
import { EXPLORE, GUIDE_ME } from '../lib/script';
import { PlaceView } from '../places/PlaceView';
import { CaptionLine } from './CaptionLine';
import { TopBar } from './TopBar';

/**
 * The visitor's page: the landing's valley at night, with the orb its only light.
 *
 * There is nowhere to type. The visitor is guided, or explores: every topic is
 * across the top, and holding the orb asks it anything.
 */
export function VisitStage({ profile }: { profile: PublicProfileDto }) {
  const root = useRef<HTMLDivElement>(null);
  const valley = useRef<HTMLCanvasElement>(null);
  const orb = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const refs = useMemo<VisitRefs>(() => ({ root, valley, orb, handle }), []);
  useSerif();
  const visit = useVisit(profile, refs);
  const { mode, place } = visit;
  const name = profile.identity.name || profile.username;

  return (
    <div className="pv-visit" ref={root} data-mode={mode} data-ready={visit.ready || undefined} data-ground="ink">
      <canvas className="pv-visit-valley" ref={valley} aria-hidden="true" onClick={visit.pressEmpty} />

      <h1 className="pv-visit-name" style={cssVars({ '--pv-chars': Math.max(name.length, 6), '--pv-word': Math.max(...name.split(/\s+/).map((word) => word.length)) })}>{name}</h1>

      <main className="pv-place" data-kind={place?.kind} data-open={place ? 'true' : undefined} onClick={(event) => { if (event.target === event.currentTarget) visit.pressEmpty(); }}>
        {place ? <PlaceView key={place.id} place={place} spot={visit.spot} onAsk={visit.ask} onOpen={visit.openPlace} onLeave={visit.leave} /> : null}
      </main>

      <TopBar visit={visit} owner={name} />

      {mode === 'arrive' ? (
        <div className="pv-choose" data-ready={visit.ready || undefined}>
          <button type="button" className="pv-choose-lead pv-focusable" onClick={() => visit.choose(true)}>{GUIDE_ME}</button>
          <button type="button" className="pv-choose-own pv-focusable" onClick={() => visit.choose(false)}>{EXPLORE}</button>
        </div>
      ) : null}

      <CaptionLine caption={visit.caption} live={visit.inCall} />

      {/* Said before the microphone can ever be on (agent decision 0009). */}
      <p className="pv-visit-fine">
        {visit.canTalk ? `${profile.agentName} is an AI. It hears you only while you hold it, and nothing you say is kept.` : `${profile.agentName} is an AI.`}
      </p>
      {mode === 'end' ? <Link className="pv-visit-own pv-focusable" to={ROUTES.SIGNUP}>Make a light of your own</Link> : null}

      <canvas className="pv-visit-orb" ref={orb} aria-hidden="true" />
      <button
        type="button"
        className="pv-visit-handle"
        ref={handle}
        aria-label={mode === 'arrive' ? `${profile.agentName}, an AI that speaks for ${name}. Press to be shown round.` : `${profile.agentName}. Press Enter to go on${visit.canTalk ? ', or hold Space to talk' : ''}.`}
      />
    </div>
  );
}
