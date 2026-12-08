import { useCallback, useEffect, useRef, useState } from 'react';
import { createGuestSession } from '@app/lib/api';
import { useAgentRoom } from './useAgentRoom';
import type { OrbHandle } from './useOrbState';

/** Fresh tokens to try after a failed join, per page load. */
const MAX_REMINTS = 2;

/** What the landing page needs to offer the visitor the microphone. */
export interface LiveKitSession {
  /** The agent is in the room and the visitor's microphone is still off. */
  canTalk: boolean;
  /** The browser refused the microphone. */
  micBlocked: boolean;
  /** The visitor's microphone is on: the agent can hear them. */
  talking: boolean;
  /** Turn the microphone on. Call it from the visitor's tap. */
  talk: () => void;
}

export interface LiveKitSessionOptions {
  /** The intro agent has shown the waitlist (once per conversation). */
  onWaitlist?: () => void;
}

/**
 * The landing page's intro conversation.
 *
 * Mints a guest session on mount, so joining is instant, then joins the room
 * the first time the orb becomes visible (a failed join mints a fresh token and
 * tries again, up to MAX_REMINTS times), listen-only: the agent introduces itself as an AI, and the
 * microphone turns on only when the visitor taps Talk (decision 0009 in the
 * agent repo). Scrolling is not consent to be heard. The connection lasts for
 * the page's lifetime: the orb scrolling in and out (GSAP) never tears it down.
 * The room itself is `useAgentRoom`; this hook only decides when to join and
 * drives the orb.
 */
export function useLiveKitSession(
  orbVisible: boolean,
  orbHandle: OrbHandle,
  options: LiveKitSessionOptions = {},
): LiveKitSession {
  const room = useAgentRoom({ amplitudeRef: orbHandle.amplitudeRef });
  const { connect, connection, activity, screen, micOn, micBlocked, enableMic } = room;

  const onWaitlistRef = useRef(options.onWaitlist);
  onWaitlistRef.current = options.onWaitlist;

  /* State, not a ref: a mint that lands after the orb appeared must trigger the join. */
  const [token, setToken] = useState<string | null>(null);
  const joinedRef = useRef(false); /* latch: join once; reset only by a failed join */
  const mountedRef = useRef(true);
  const remintsRef = useRef(0);

  const mint = useCallback(() => {
    createGuestSession()
      .then((session) => {
        if (mountedRef.current) setToken(session.participantToken);
      })
      .catch((err: unknown) => {
        if (mountedRef.current) console.error('[intro-voice] session creation failed', err);
      });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    mint();
    return () => {
      mountedRef.current = false;
    };
  }, [mint]);

  /* Join the first time the orb is visible and a token is ready. */
  useEffect(() => {
    if (!orbVisible || joinedRef.current || !token) return;
    joinedRef.current = true;
    connect(token, { mic: false }).catch((err: unknown) => {
      console.error('[intro-voice] connect failed', err);
      joinedRef.current = false;
      setToken(null);
      // Tokens live 10 minutes: a visitor who lingered before scrolling holds an expired
      // one. Mint a fresh one, and its arrival retries the join. Capped, so an outage
      // does not turn into a mint loop; after that the orb just stays quiet.
      if (remintsRef.current < MAX_REMINTS) {
        remintsRef.current += 1;
        mint();
      }
    });
  }, [orbVisible, token, connect, mint]);

  /* The orb mirrors the conversation. It never looks like it is listening while the mic is off. */
  useEffect(() => {
    if (connection === 'idle') {
      if (joinedRef.current) orbHandle.setDormant();
      return;
    }
    if (activity === 'speaking') orbHandle.setSpeaking();
    else if (activity === 'listening' && micOn) orbHandle.setListening();
    else orbHandle.setIdle();
  }, [connection, activity, micOn, orbHandle]);

  useEffect(() => {
    if (screen.waitlist) onWaitlistRef.current?.();
  }, [screen.waitlist]);

  return { canTalk: connection === 'live' && !micOn, micBlocked, talking: micOn, talk: enableMic };
}
