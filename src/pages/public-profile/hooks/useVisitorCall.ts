import { useCallback, useEffect, useRef, useState } from 'react';
import { createUserSession, markBooked } from '@app/lib/api';
import { isApiError } from '@app/lib/api/errors';
import { useAgentRoom, type AgentActivity, type AgentRoom, type Transcript } from '@app/hooks/useAgentRoom';
import type { ScreenState } from '@app/lib/livekit/screenState';

/**
 * - `off`: no call. Looking round costs nothing and needs none.
 * - `waking`: the call is being made.
 * - `live`: the agent is there.
 */
export type VoiceStatus = 'off' | 'waking' | 'live';

/** Why there is no call. Each has one line to say (`refusalLine`). */
export type VoiceTrouble =
  | 'mic-blocked'
  /** This owner's minutes for the month are used up. */
  | 'resting'
  /** Clears by itself in minutes. */
  | 'busy'
  /** The whole platform is done for today. */
  | 'closed-today'
  /** This visitor has had their share of today. */
  | 'enough-today'
  | 'failed';

/** Each refusal `code` the backend sends with a 429. */
const REFUSALS: Record<string, VoiceTrouble> = {
  MINUTE_BUDGET_EXHAUSTED: 'resting',
  AGENT_BUSY: 'busy',
  DAILY_CAPACITY_REACHED: 'closed-today',
  VISITOR_LIMIT_REACHED: 'enough-today',
};

/** An open call that nobody is using is hung up: the minutes are the owner's. */
const QUIET_MS = 30_000;
/** An agent that has not come by now is not coming. */
const AGENT_WAIT_MS = 12_000;
/**
 * How long a pass into a call is kept for the next try when this one was dropped
 * before it was used. Each pass reserves the owner's minutes until it runs out (10 minutes,
 * `SESSION_TOKEN_TTL_MINUTES` in the backend), so an unused one is not thrown away.
 */
const PASS_MS = 9 * 60_000;

function troubleOf(err: unknown): VoiceTrouble {
  if (!isApiError(err) || err.status !== 429) return 'failed';
  const code = (err.body as { code?: unknown } | null | undefined)?.code;
  // The throttler's own 429 has no code: too many tries in a minute.
  return typeof code === 'string' ? REFUSALS[code] ?? 'busy' : 'busy';
}

/** Asks for the microphone and lets it go again. False when it is refused or missing. */
async function micAllowed(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch {
    return false;
  }
}

export interface VisitorCall {
  status: VoiceStatus;
  /** The microphone is open: the agent hears the visitor whenever they speak, also over its own voice. */
  micOn: boolean;
  /** The visitor is talking right now. */
  speaking: boolean;
  activity: AgentActivity;
  screen: ScreenState;
  transcript: Transcript | null;
  trouble: VoiceTrouble | null;
  amplitudeRef: React.MutableRefObject<number>;
  /**
   * Makes the call with the microphone open. True once the agent is there. `needMic`: no
   * microphone, no call, because the visitor came to talk; without it they came to listen, and may.
   */
  start: (options: { needMic: boolean }) => Promise<boolean>;
  setMic: (on: boolean) => void;
  openTour: AgentRoom['openTour'];
  tell: AgentRoom['tell'];
  hush: AgentRoom['hush'];
  hangUp: () => void;
  /** The owner's booking page was opened. Counted when this visit had a call. */
  booked: () => void;
}

/**
 * The visitor's side of a conversation. As on any call: the microphone is open
 * until it is muted or the call ends, and speaking interrupts.
 *
 * Nothing is dialled until the visitor asks to be shown round or to talk, so opening
 * a link, looking at every place or leaving a tab open never costs a call.
 */
export function useVisitorCall(username: string): VisitorCall {
  const room = useAgentRoom();
  const { connection, activity, micOn, visitorSpeaking, connect, whenAgentReady, disconnect, enableMic, disableMic, openTour, tell, hush } = room;
  const [waking, setWaking] = useState(false);
  const [trouble, setTrouble] = useState<VoiceTrouble | null>(null);
  const pass = useRef<{ token: string; id: string; until: number } | null>(null);
  /** The last call of this visit, over or not. */
  const session = useRef<string | null>(null);
  /** Bumped by every start and hang-up, so a call answered too late is dropped. */
  const attempt = useRef(0);

  const status: VoiceStatus = waking || connection === 'connecting' ? 'waking' : connection === 'idle' ? 'off' : 'live';

  const hangUp = useCallback(() => {
    attempt.current += 1;
    setWaking(false);
    disconnect();
  }, [disconnect]);

  const start = useCallback(async ({ needMic }: { needMic: boolean }): Promise<boolean> => {
    setTrouble(null);
    if (connection === 'live') return true;
    const mine = ++attempt.current;
    const wanted = () => mine === attempt.current;
    setWaking(true);
    try {
      // Asked before the call is made: a visitor who came to talk and says no costs nothing.
      if (needMic && !(await micAllowed())) { if (wanted()) setTrouble('mic-blocked'); return false; }
      if (!wanted()) return false;
      if (!pass.current || pass.current.until < Date.now()) {
        const made = await createUserSession(username);
        pass.current = { token: made.participantToken, id: made.sessionId, until: Date.now() + PASS_MS };
      }
      if (!wanted()) return false;
      const { token, id } = pass.current;
      pass.current = null; // good for one call: its room is gone once it is left
      // The microphone opens alongside. Whoever came to listen is not kept waiting by the browser's question.
      await connect(token, { mic: true });
      const ready = wanted() && (await whenAgentReady(AGENT_WAIT_MS));
      if (!wanted()) return false;
      if (!ready) { disconnect(); setTrouble('failed'); return false; }
      session.current = id;
      return true;
    } catch (err) {
      if (!wanted()) return false;
      const reason = troubleOf(err);
      if (reason === 'failed') console.error('[visitor-voice] could not start a call', err);
      setTrouble(reason);
      return false;
    } finally {
      if (wanted()) setWaking(false);
    }
  }, [connection, username, connect, whenAgentReady, disconnect]);

  const booked = useCallback(() => { if (session.current) markBooked(session.current); }, []);

  const setMic = useCallback((on: boolean) => { if (on) enableMic(); else disableMic(); }, [enableMic, disableMic]);

  useEffect(() => {
    if (status !== 'live' || visitorSpeaking || activity === 'speaking') return;
    const timer = window.setTimeout(hangUp, QUIET_MS);
    return () => window.clearTimeout(timer);
  }, [status, visitorSpeaking, activity, hangUp]);

  useEffect(() => {
    const leave = () => { if (document.hidden) hangUp(); };
    document.addEventListener('visibilitychange', leave);
    return () => document.removeEventListener('visibilitychange', leave);
  }, [hangUp]);

  return {
    status, micOn, speaking: micOn && visitorSpeaking, activity,
    screen: room.screen, transcript: room.transcript, trouble, amplitudeRef: room.amplitudeRef,
    start, setMic, openTour, tell, hush, hangUp, booked,
  };
}
