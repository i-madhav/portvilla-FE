import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, ButtonLink } from '@app/shared-components/ui';
import { useOrbState } from '@app/hooks/useOrbState';
import { useLiveKitSession } from '@app/hooks/useLiveKitSession';
import { useMediaQuery } from '@app/hooks/useMediaQuery';
import { useReducedMotion } from '@app/hooks/useReducedMotion';
import { IntroStage } from './components/IntroStage';
import { useCardStack } from './hooks/useCardStack';
import { NAV, SECTIONS, VOICE } from './lib/copy';
import { DawnBand } from './sections/DawnBand';
import { Facts } from './sections/Facts';
import { FeatureTabs } from './sections/FeatureTabs';
import { Footer } from './sections/Footer';
import { HowItWorks } from './sections/HowItWorks';
import './landing.css';

/* Newsreader sets the landing's display headlines only (launch 1.6, L1), so it loads here, not globally. */
const SERIF_ID = 'pv-font-serif';
const SERIF_HREF = 'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap';

/* Phones get the hero without the intro (landing/mockup/LandingPhone.dc.html). */
const PHONE_QUERY = '(max-width: 767px)';

/* How long a press of Talk waits for the room before it says to try again. */
const CONNECT_WAIT_MS = 8000;

/**
 * The landing page (launch item 1.6): a scroll intro through the valley that
 * ends as the hero, where the visitor can talk to Portvilla's own agent or
 * create theirs, then the sections as a stack of full-screen cards, each
 * sliding up over the last (useCardStack). Under reduced motion, and on
 * phones, the page starts at the hero. Design:
 * docs/plan/launch/phase-1/landing/build-plan.md.
 */
export default function LandingPage() {
  const orb = useOrbState();
  const reduced = useReducedMotion();
  const compact = useMediaQuery(PHONE_QUERY);
  const pageRef = useRef<HTMLDivElement>(null);
  useCardStack(pageRef, reduced);

  /*
   * The voice room joins listen-only once the orb has risen in the intro
   * (decision 0009 in the agent repo). Without the intro nothing rises, so it
   * joins on the first press of Talk instead, and the mic turns on once the
   * room is up: no agent session for a visitor who never asked for one.
   */
  const [awake, setAwake] = useState(false);
  const voice = useLiveKitSession(awake, orb);
  const [pending, setPending] = useState(false);
  const [notReady, setNotReady] = useState(false);

  useEffect(() => {
    if (document.getElementById(SERIF_ID)) return;
    const link = Object.assign(document.createElement('link'), { id: SERIF_ID, rel: 'stylesheet', href: SERIF_HREF });
    document.head.appendChild(link);
  }, []);

  const { canTalk, talk: enableMic } = voice;
  useEffect(() => {
    if (!pending || !canTalk) return;
    setPending(false);
    enableMic();
  }, [pending, canTalk, enableMic]);

  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setPending(false);
      setNotReady(true);
    }, CONNECT_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [pending]);

  const onAwake = useCallback(() => setAwake(true), []);
  const talk = () => {
    setNotReady(false);
    if (canTalk) enableMic();
    else if (!awake) {
      setAwake(true);
      setPending(true);
    } else setNotReady(true);
  };

  const message = voice.micBlocked
    ? VOICE.micBlocked
    : voice.talking
      ? VOICE.listening
      : pending
        ? VOICE.connecting
        : notReady
          ? VOICE.notReady
          : VOICE.consent;
  const alerting = voice.micBlocked || notReady;

  return (
    <div className="pv-landing" ref={pageRef}>
      <IntroStage
        orb={orb}
        onAwake={onAwake}
        still={reduced}
        compact={compact}
        nav={
          <>
            <nav className="pv-landing-links" aria-label="Sections">
              {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`} className="pv-focusable">{s.label}</a>)}
            </nav>
            <ButtonLink to="/login" variant="tertiary">{NAV.signIn}</ButtonLink>
            <ButtonLink to="/signup" variant="primary" className="pv-landing-header-create">{NAV.create}</ButtonLink>
          </>
        }
        actions={
          <>
            <div className="pv-intro-actions-row">
              <Button variant="primary" size="lg" icon="mic" onClick={talk} disabled={voice.talking} loading={pending}>
                {VOICE.talk}
              </Button>
              <ButtonLink to="/signup" size="lg">{NAV.create}</ButtonLink>
            </div>
            <p className="pv-intro-consent" role={alerting ? 'alert' : 'status'}>{message}</p>
          </>
        }
      >
        <FeatureTabs />
        <DawnBand />
        <HowItWorks />
        <Facts />
      </IntroStage>
      <Footer />
    </div>
  );
}
