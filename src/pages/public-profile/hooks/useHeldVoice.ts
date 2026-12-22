import { useCallback, useEffect, useRef, useState } from 'react';
import { createUserSession } from '@app/lib/api';
import { isApiError } from '@app/lib/api/errors';
import { useAgentRoom, type AgentActivity, type Transcript } from '@app/hooks/useAgentRoom';
import type { ScreenState } from '@app/lib/livekit/screenState';

/**
 * - `off`: no call. Looking round costs nothing and needs none.
 * - `waking`: held for the first time; the call is being made.
 * - `live`: the agent is there, whether or not the orb is held.
 */
export type VoiceStatus = 'off' | 'waking' | 'live';

/** Why holding the orb did not work, or not yet. Each has one line to say (`refusalLine`). */
export type VoiceTrouble =
  /** The browser has just been given the microphone; the hold was lost to its prompt. */
  | 'hold-again'
  /** Let go before the agent was there. */
  | 'let-go'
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
/** One turn. A forgotten finger, or a key held down by a book, does not talk all day. */
const LONGEST_HOLD_MS = 25_000;

/**
 * How long a pass into a call is kept for the next hold when this one was let go
 * too soon. Each pass reserves the owner's minutes until it runs out (10 minutes,
 * `SESSION_TOKEN_TTL_MINUTES` in the backend), so an unused one is not thrown away.
 */
const PASS_MS = 9 * 60_000;

function troubleOf(err: unknown): VoiceTrouble {
  if (!isApiError(err) || err.status !== 429) return 'failed';
  const code = (err.body as { code?: unknown } | null | undefined)?.code;
  // The throttler's own 429 has no code: too many tries in a minute.
  return typeof code === 'string' ? REFUSALS[code] ?? 'busy' : 'busy';
}

/** True when the browser will open the microphone without asking. */
async function micGranted(): Promise<boolean> {
  try {
    const { state } = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return state === 'granted';
  } catch {
    return false; // a browser that cannot say (Firefox): ask, which is instant once granted
  }
}

/** Asks for the microphone and lets it go again. False when it is refused or missing. */
async function askForMic(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch {
    return false;
  }
}

export interface HeldVoice {
  status: VoiceStatus;
  /** The microphone is open and the agent is hearing it. */
  hearing: boolean;
  activity: AgentActivity;
  screen: ScreenState;
  transcript: Transcript | null;
  trouble: VoiceTrouble | null;
  amplitudeRef: React.MutableRefObject<number>;
  /** The visitor holds the orb. */
  hold: () => void;
  release: () => void;
  hangUp: () => void;
}

/**
 * The visitor's side of a conversation: talk by holding the orb.
 *
 * Nothing is dialled until the first hold, so opening a link, looking at every
 * place or leaving a tab open never costs a call. The microphone is asked for
 * before the call is made, so a visitor who says no costs nothing either; and
 * it is open only while the orb is held.
 */
export function useHeldVoice(username: string): HeldVoice {
  const room = useAgentRoom();
  const { connection, activity, micOn, micBlocked, connect, whenAgentReady, disconnect, setTalking } = room;
  const [waking, setWaking] = useState(false);
  const [held, setHeld] = useState(false);
  const [trouble, setTrouble] = useState<VoiceTrouble | null>(null);
  const heldRef = useRef(false);
  const pass = useRef<{ token: string; until: number } | null>(null);
  /** Bumped by every wake and hang-up, so a call answered too late is dropped. */
  const attempt = useRef(0);

  const status: VoiceStatus = waking || connection === 'connecting' ? 'waking' : connection === 'idle' ? 'off' : 'live';

  const hangUp = useCallback(() => {
    attempt.current += 1;
    heldRef.current = false;
    setHeld(false);
    setWaking(false);
    disconnect();
  }, [disconnect]);

  const wake = useCallback(async () => {
    const mine = ++attempt.current;
    const wanted = () => mine === attempt.current && heldRef.current;
    setWaking(true);
    try {
      if (!(await micGranted())) {
        const allowed = await askForMic();
        if (mine !== attempt.current) return;
        if (!allowed) { setTrouble('mic-blocked'); return; }
        // The browser's prompt takes the pointer with it, so the hold is over.
        if (!heldRef.current) { setTrouble('hold-again'); return; }
      }
      if (!pass.current || pass.current.until < Date.now()) {
        const session = await createUserSession(username);
        pass.current = { token: session.participantToken, until: Date.now() + PASS_MS };
      }
      if (!wanted()) return;
      const { token } = pass.current;
      pass.current = null; // good for one call: its room is gone once it is left
      await connect(token, { mic: false });
      const ready = wanted() && (await whenAgentReady(AGENT_WAIT_MS));
      if (!wanted()) { if (mine === attempt.current) disconnect(); return; }
      if (!ready) { disconnect(); setTrouble('failed'); return; }
      await setTalking(true);
    } catch (err) {
      if (mine !== attempt.current) return;
      const reason = troubleOf(err);
      if (reason === 'failed') console.error('[visitor-voice] could not start a call', err);
      setTrouble(reason);
    } finally {
      if (mine === attempt.current) setWaking(false);
    }
  }, [username, connect, whenAgentReady, disconnect, setTalking]);

  const hold = useCallback(() => {
    heldRef.current = true;
    setHeld(true);
    setTrouble(null);
    if (connection === 'live') void setTalking(true);
    else if (connection === 'idle' && !waking) void wake();
  }, [connection, waking, setTalking, wake]);

  const release = useCallback(() => {
    if (!heldRef.current) return;
    heldRef.current = false;
    setHeld(false);
    if (connection === 'live' && !waking) { void setTalking(false); return; }
    // Let go while the call was being made. The prompt for the microphone also
    // ends a hold; `wake` answers that one itself.
    if (connection === 'connecting' || connection === 'live') { hangUp(); setTrouble('let-go'); }
    else if (waking) {
      void micGranted().then((granted) => { if (granted && !heldRef.current) { hangUp(); setTrouble('let-go'); } });
    }
  }, [connection, waking, setTalking, hangUp]);

  useEffect(() => {
    if (!held) return;
    const timer = window.setTimeout(release, LONGEST_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [held, release]);

  useEffect(() => {
    if (status !== 'live' || held || activity === 'speaking') return;
    const timer = window.setTimeout(hangUp, QUIET_MS);
    return () => window.clearTimeout(timer);
  }, [status, held, activity, hangUp]);

  useEffect(() => {
    const leave = () => { if (document.hidden) hangUp(); };
    document.addEventListener('visibilitychange', leave);
    return () => document.removeEventListener('visibilitychange', leave);
  }, [hangUp]);

  return {
    status,
    hearing: held && micOn,
    activity,
    screen: room.screen,
    transcript: room.transcript,
    trouble: micBlocked ? 'mic-blocked' : trouble,
    amplitudeRef: room.amplitudeRef,
    hold,
    release,
    hangUp,
  };
}
