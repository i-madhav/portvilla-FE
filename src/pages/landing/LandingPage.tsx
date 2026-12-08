import { useCallback, useEffect, useState } from 'react';
import { Button, ButtonLink } from '@app/shared-components/ui';
import { useOrbState } from '@app/hooks/useOrbState';
import { useLiveKitSession } from '@app/hooks/useLiveKitSession';
import { IntroStage } from './components/IntroStage';
import { NAV, VOICE } from './lib/copy';
import './landing.css';

/* Newsreader sets the landing's display headlines only (launch 1.6, L1), so it loads here, not globally. */
const SERIF_ID = 'pv-font-serif';
const SERIF_HREF = 'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap';

/**
 * The landing page (launch item 1.6): a scroll intro through the valley that
 * ends as the hero, where the visitor can talk to Portvilla's own agent or
 * create theirs. Design: docs/plan/launch/phase-1/landing/build-plan.md.
 */
export default function LandingPage() {
  const orb = useOrbState();
  /* The voice room joins listen-only once the orb has risen (decision 0009 in the agent repo). */
  const [awake, setAwake] = useState(false);
  const voice = useLiveKitSession(awake, orb);
  const [notReady, setNotReady] = useState(false);

  useEffect(() => {
    if (document.getElementById(SERIF_ID)) return;
    const link = Object.assign(document.createElement('link'), { id: SERIF_ID, rel: 'stylesheet', href: SERIF_HREF });
    document.head.appendChild(link);
  }, []);

  const onAwake = useCallback(() => setAwake(true), []);
  const talk = () => {
    if (voice.canTalk) {
      setNotReady(false);
      voice.talk();
    } else {
      setNotReady(true);
    }
  };

  const message = voice.micBlocked ? VOICE.micBlocked : voice.talking ? VOICE.listening : notReady ? VOICE.notReady : VOICE.consent;
  const alerting = voice.micBlocked || notReady;

  return (
    <div className="pv-landing">
      <IntroStage
        orb={orb}
        onAwake={onAwake}
        nav={
          <>
            <ButtonLink to="/login" variant="ghost">{NAV.signIn}</ButtonLink>
            <ButtonLink to="/signup" variant="primary">{NAV.create}</ButtonLink>
          </>
        }
        actions={
          <>
            <div className="pv-intro-actions-row">
              <Button variant="primary" size="lg" icon="mic" onClick={talk} disabled={voice.talking}>
                {VOICE.talk}
              </Button>
              <ButtonLink to="/signup" size="lg">{NAV.create}</ButtonLink>
            </div>
            <p className="pv-intro-consent" role={alerting ? 'alert' : 'status'}>{message}</p>
          </>
        }
      />
    </div>
  );
}
