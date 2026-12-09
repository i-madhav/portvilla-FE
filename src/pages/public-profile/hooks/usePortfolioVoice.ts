import { useCallback, useRef, useState } from 'react';
import { createUserSession } from '@app/lib/api';
import { isApiError } from '@app/lib/api/errors';
import { useAgentRoom, type AgentActivity } from '@app/hooks/useAgentRoom';
import type { FocusKey, IncomingSlide } from '@typings/slides';

export type { AgentActivity };

/**
 * `resting` is the backend's monthly minute budget saying no (429 with
 * `code: "MINUTE_BUDGET_EXHAUSTED"`). It is not an error the visitor can retry
 * out of, so the surface says so instead of offering the button again.
 *
 * `busy` is a spend limit that clears by itself: the agent's other open
 * conversations (`AGENT_BUSY`) or the platform's daily ceiling
 * (`DAILY_CAPACITY_REACHED`). The button stays, with "try again later".
 *
 * `connecting` also covers a live room that LiveKit is reconnecting: the slide
 * stays on screen and comes back from the agent's snapshot (decision 0007).
 */
export type VoiceStatus = 'idle' | 'connecting' | 'live' | 'error' | 'resting' | 'busy';

type Refusal = Extract<VoiceStatus, 'error' | 'resting' | 'busy'>;

/** Each spend-limit `code` the backend can send with a 429, and what the visitor sees. */
const REFUSAL_STATUS: Record<string, Refusal> = {
  MINUTE_BUDGET_EXHAUSTED: 'resting',
  AGENT_BUSY: 'busy',
  DAILY_CAPACITY_REACHED: 'busy',
};

/** The status a refused mint maps to, or null for any other failure (including the plain throttler 429). */
function refusalStatus(err: unknown): Refusal | null {
  if (!isApiError(err) || err.status !== 429) return null;
  const body = err.body as { code?: unknown } | null | undefined;
  return typeof body?.code === 'string' ? REFUSAL_STATUS[body.code] ?? null : null;
}

/** Where the agent's presence sits, driven by ORB_TO_PIP / ORB_FULLSCREEN. */
export type StageLayout = 'centre' | 'pip';

export interface PortfolioVoice {
  status: VoiceStatus;
  /** The room is up but the microphone is not. They can still hear the agent. */
  micBlocked: boolean;
  activity: AgentActivity;
  layout: StageLayout;
  /** The slide currently on screen, or null when the agent has cleared it. */
  slide: IncomingSlide | null;
  /** What the agent is pointing at on that slide, or null. Plan §15. */
  focusKey: FocusKey | null;
  /** 0–1, updated per animation frame. A ref so the indicator never re-renders the page. */
  amplitudeRef: React.MutableRefObject<number>;
  start: () => void;
  stop: () => void;
}

/**
 * The visitor's side of a portfolio conversation.
 *
 * Connects **on an explicit click**, never on load: it turns on a microphone
 * and starts billing a voice session, neither of which should happen because
 * someone opened a link. The room itself is `useAgentRoom`; this hook adds the
 * mint and what a refused mint means.
 */
export function usePortfolioVoice(username: string | undefined): PortfolioVoice {
  const room = useAgentRoom();
  const [minting, setMinting] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  /* Bumped by every start and stop, so a mint that returns after "End" never connects. */
  const attemptRef = useRef(0);
  const { connect, disconnect } = room;

  const start = useCallback(() => {
    if (!username || minting || room.connection !== 'idle') return;
    const attempt = ++attemptRef.current;
    setRefusal(null);
    setMinting(true);
    createUserSession(username)
      .then((session) => {
        if (attempt !== attemptRef.current) return;
        setMinting(false);
        return connect(session.participantToken);
      })
      .catch((err: unknown) => {
        if (attempt !== attemptRef.current) return;
        setMinting(false);
        const refused = refusalStatus(err);
        if (!refused) console.error('[portfolio-voice] could not start session', err);
        setRefusal(refused ?? 'error');
      });
  }, [username, minting, room.connection, connect]);

  const stop = useCallback(() => {
    attemptRef.current += 1;
    setMinting(false);
    setRefusal(null);
    disconnect();
  }, [disconnect]);

  const status: VoiceStatus =
    refusal ??
    (minting || room.connection === 'connecting' || room.connection === 'reconnecting'
      ? 'connecting'
      : room.connection);

  return {
    status,
    micBlocked: room.micBlocked,
    activity: room.activity,
    layout: room.screen.layout,
    slide: room.screen.slide,
    focusKey: room.screen.focusKey,
    amplitudeRef: room.amplitudeRef,
    start,
    stop,
  };
}
