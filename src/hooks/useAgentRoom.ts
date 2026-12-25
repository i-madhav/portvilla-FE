import { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, RpcError, Track } from 'livekit-client';
import type { Participant, RemoteParticipant, RemoteTrack } from 'livekit-client';
import { UI_COMMAND_TOPIC, parseUiCommand } from '@app/lib/livekit/uiCommands';
import {
  INITIAL_SCREEN,
  SCREEN_ATTRIBUTE,
  applyCommand,
  parseScreenSnapshot,
  type ScreenState,
} from '@app/lib/livekit/screenState';

/** LiveKit's topic for live transcriptions, the agent's and the visitor's. */
const TRANSCRIPTION_TOPIC = 'lk.transcription';

/** The agent's own word on where it is. Absent until its session has started. */
const AGENT_STATE = 'lk.agent.state';

/** Hold-to-talk, as RPC methods the agent registers (`portvilla-agent/agent/core/push_to_talk.py`). */
const TURN = { start: 'start_turn', end: 'end_turn' } as const;
/** Leading the visitor, as RPC methods too (`portvilla-agent/agent/portfolio/guide.py`). */
const GUIDE = { open: 'open_tour', tell: 'tell_slide', hush: 'hush' } as const;
/** An answer comes once the words have been said. */
const LONGEST_TELLING_MS = 90_000;

/**
 * How asking the agent to say something ended. `unknown`: it has nothing for that,
 * or is an older agent that cannot be asked.
 */
export type Told = 'told' | 'interrupted' | 'unknown';

/** The last words are still in the air when the visitor lets go. */
const LAST_WORDS_MS = 180;
/** An agent without those methods ends a turn by hearing silence, so it is given some. */
const SILENCE_TAIL_MS = 1000;

const pause = (ms: number) => new Promise((done) => window.setTimeout(done, ms));

const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL ?? 'wss://portvilla-crjwmpba.livekit.cloud';

/** Where the room is. `reconnecting` keeps everything on screen while LiveKit recovers. */
export type AgentConnection = 'idle' | 'connecting' | 'live' | 'reconnecting';

/** What the visitor should understand the agent to be doing right now. */
export type AgentActivity = 'waiting' | 'listening' | 'speaking';

/** What is being said right now, as text. One line at a time: the newest replaces the last. */
export interface Transcript {
  who: 'agent' | 'visitor';
  text: string;
}

export interface AgentRoom {
  connection: AgentConnection;
  activity: AgentActivity;
  screen: ScreenState;
  /**
   * The room is up but the microphone is not — the visitor denied it, ignored
   * the prompt, or has no input device. They can still hear the agent.
   */
  micBlocked: boolean;
  /** The visitor's microphone is published: the agent can hear them. */
  micOn: boolean;
  /** The live caption, or null before anyone has spoken. */
  transcript: Transcript | null;
  /** 0–1, updated per animation frame. A ref so the indicator never re-renders the page. */
  amplitudeRef: React.MutableRefObject<number>;
  /**
   * Join with a minted token. Rejects if the room cannot be joined; the hook is idle again.
   * `mic: false` joins listen-only, for a page that asks first (decision 0009).
   */
  connect: (token: string, options?: { mic?: boolean }) => Promise<void>;
  /** Resolves true once the agent is in the room and able to hear, false after `timeoutMs`. */
  whenAgentReady: (timeoutMs: number) => Promise<boolean>;
  /** Turn the microphone on in a live room. Call it from the visitor's tap. */
  enableMic: () => void;
  /**
   * Hold-to-talk: open the microphone and take the turn, or close it and hand the
   * turn over. The microphone is released, not just muted, so the browser's own
   * recording light goes out. Resolves once the change has reached the agent.
   */
  setTalking: (talking: boolean) => Promise<void>;
  /** Have the agent greet the visitor and say it will show them round. Resolves once it has. */
  openTour: () => Promise<Told>;
  /** Have the agent show a slide and talk about it. A new call, or a hold, cuts it off. */
  tell: (slideId: string, options?: { focusKey?: string | null; last?: boolean }) => Promise<Told>;
  /** Have the agent stop talking. */
  hush: () => void;
  disconnect: () => void;
}

/**
 * One conversation with an agent, for any page (decision 0007).
 *
 * Owns the room and everything both pages need from it: the microphone,
 * started with LiveKit's pre-connect buffer alongside the connection so early
 * words reach the agent; the agent's audio and its amplitude; who is speaking;
 * and the screen state, from `ui-command` packets as they arrive and from the
 * agent's `portvilla.screen` attribute on join and after every reconnect.
 *
 * Pages keep only what is theirs: when to mint and connect, whether the
 * microphone waits for a tap, and what a refusal means. The conversation ends when the page that owns it unmounts.
 */
export function useAgentRoom(options: { amplitudeRef?: React.MutableRefObject<number> } = {}): AgentRoom {
  const [connection, setConnection] = useState<AgentConnection>('idle');
  const [activity, setActivity] = useState<AgentActivity>('waiting');
  const [screen, setScreen] = useState<ScreenState>(INITIAL_SCREEN);
  const [micBlocked, setMicBlocked] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [transcript, setTranscript] = useState<Transcript | null>(null);

  const ownAmplitudeRef = useRef(0);
  const amplitudeRef = options.amplitudeRef ?? ownAmplitudeRef;

  const roomRef = useRef<Room | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  /** Whether this agent takes turns by RPC; null until it has been asked. */
  const turnsRef = useRef<boolean | null>(null);
  /** Bumped by every press and release, so a slow one cannot undo the next. */
  const talkRef = useRef(0);

  const stopAudio = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    void audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    audioElRef.current?.remove();
    audioElRef.current = null;
    amplitudeRef.current = 0;
  }, [amplitudeRef]);

  const reset = useCallback(() => {
    stopAudio();
    roomRef.current = null;
    setConnection('idle');
    setActivity('waiting');
    setScreen(INITIAL_SCREEN);
    setMicBlocked(false);
    setMicOn(false);
    setTranscript(null);
    turnsRef.current = null;
  }, [stopAudio]);

  const disconnect = useCallback(() => {
    const room = roomRef.current;
    reset();
    void room?.disconnect();
  }, [reset]);

  /* A conversation must not outlive the page that owns it. */
  useEffect(() => disconnect, [disconnect]);

  /* Not awaited by callers: a permission prompt the visitor never answers never settles. */
  const publishMic = useCallback((room: Room, preConnectBuffer: boolean) => {
    const current = () => roomRef.current === room;
    setMicBlocked(false);
    room.localParticipant
      .setMicrophoneEnabled(true, undefined, { preConnectBuffer })
      .then(() => {
        if (current()) setMicOn(true);
      })
      .catch((err: unknown) => {
        if (!current()) return;
        console.warn('[agent-room] microphone unavailable', err);
        setMicBlocked(true);
      });
  }, []);

  const enableMic = useCallback(() => {
    const room = roomRef.current;
    if (!room) return;
    void room.startAudio().catch(() => {}); // the tap also unblocks playback autoplay held back
    publishMic(room, false);
  }, [publishMic]);

  const whenAgentReady = useCallback(async (timeoutMs: number) => {
    const room = roomRef.current;
    const giveUp = performance.now() + timeoutMs;
    while (room && roomRef.current === room && performance.now() < giveUp) {
      const agent = [...room.remoteParticipants.values()].find((p) => p.isAgent);
      const state = agent?.attributes[AGENT_STATE];
      if (state && state !== 'initializing') return true;
      await pause(80);
    }
    return false;
  }, []);

  /** Tells the agent whose turn it is. False when it does not take turns that way. */
  const callTurn = useCallback(async (room: Room, method: string): Promise<boolean> => {
    if (turnsRef.current === false) return false;
    const agent = [...room.remoteParticipants.values()].find((p) => p.isAgent);
    if (!agent) return false;
    try {
      await room.localParticipant.performRpc({ destinationIdentity: agent.identity, method, payload: '', responseTimeout: 3000 });
      turnsRef.current = true;
      return true;
    } catch (err) {
      // A lost reply says nothing about what the agent can do; only this does.
      if (err instanceof RpcError && err.code === RpcError.ErrorCode.UNSUPPORTED_METHOD) turnsRef.current = false;
      return false;
    }
  }, []);

  const setTalking = useCallback(async (talking: boolean) => {
    const room = roomRef.current;
    if (!room) return;
    const mine = ++talkRef.current;
    const current = () => roomRef.current === room && talkRef.current === mine;
    try {
      if (talking) {
        setTranscript(null);
        void room.startAudio().catch(() => {});
        await callTurn(room, TURN.start);
        if (!current()) return;
        await room.localParticipant.setMicrophoneEnabled(true);
        // Let go while the microphone was opening: close it again.
        if (!current() && roomRef.current === room) await room.localParticipant.setMicrophoneEnabled(false);
        else setMicOn(true);
      } else {
        await pause(turnsRef.current ? LAST_WORDS_MS : SILENCE_TAIL_MS);
        if (!current()) return;
        await room.localParticipant.setMicrophoneEnabled(false);
        setMicOn(false);
        await callTurn(room, TURN.end);
      }
    } catch (err) {
      if (!current()) return;
      console.warn('[agent-room] microphone unavailable', err);
      setMicBlocked(true);
    }
  }, [callTurn]);

  const askToTell = useCallback(async (method: string, payload = ''): Promise<Told> => {
    const room = roomRef.current;
    const agent = room && [...room.remoteParticipants.values()].find((p) => p.isAgent);
    if (!agent) return 'unknown';
    setTranscript(null);
    try {
      const answer = await room.localParticipant.performRpc({ destinationIdentity: agent.identity, method, payload, responseTimeout: LONGEST_TELLING_MS });
      return answer === 'told' || answer === 'interrupted' ? answer : 'unknown';
    } catch (err) {
      // Only an agent that cannot be asked is worth telling some other way.
      return err instanceof RpcError && err.code === RpcError.ErrorCode.UNSUPPORTED_METHOD ? 'unknown' : 'interrupted';
    }
  }, []);

  const openTour = useCallback(() => askToTell(GUIDE.open), [askToTell]);
  const tell = useCallback<AgentRoom['tell']>(
    (slideId, { focusKey = null, last = false } = {}) => askToTell(GUIDE.tell, JSON.stringify({ slideId, focusKey, last })),
    [askToTell],
  );
  const hush = useCallback(() => {
    const room = roomRef.current;
    const agent = room && [...room.remoteParticipants.values()].find((p) => p.isAgent);
    if (agent) void room.localParticipant.performRpc({ destinationIdentity: agent.identity, method: GUIDE.hush, payload: '' }).catch(() => {});
  }, []);

  const connect = useCallback(
    async (token: string, { mic = true }: { mic?: boolean } = {}) => {
      if (roomRef.current) return;
      const room = new Room({ publishDefaults: { stopMicTrackOnMute: true } });
      roomRef.current = room;
      const current = () => roomRef.current === room;
      setConnection('connecting');

      /* The attribute is the truth on (re)join: packets sent meanwhile may be lost. */
      const resync = () => {
        const agent = [...room.remoteParticipants.values()].find((p) => p.isAgent);
        const snapshot = parseScreenSnapshot(agent?.attributes[SCREEN_ATTRIBUTE]);
        if (snapshot) setScreen(snapshot);
        if (room.remoteParticipants.size > 0) setActivity((a) => (a === 'waiting' ? 'listening' : a));
      };

      const playAgent = (track: RemoteTrack) => {
        stopAudio();
        const el = track.attach();
        el.autoplay = true;
        document.body.appendChild(el);
        audioElRef.current = el;

        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaStreamSource(new MediaStream([track.mediaStreamTrack])).connect(analyser);
        audioCtxRef.current = ctx;
        const bins = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (audioCtxRef.current !== ctx) return;
          analyser.getByteFrequencyData(bins);
          const rms = bins.reduce((sum, v) => sum + v * v, 0) / bins.length;
          amplitudeRef.current = Math.min(1, Math.sqrt(rms) / 128);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      };

      room
        .on(RoomEvent.TrackSubscribed, (track, _pub, participant: RemoteParticipant) => {
          if (track.kind === Track.Kind.Audio && !participant.isLocal) playAgent(track);
        })
        .on(RoomEvent.TrackUnsubscribed, (track, _pub, participant: RemoteParticipant) => {
          if (track.kind !== Track.Kind.Audio || participant.isLocal) return;
          track.detach();
          stopAudio();
          setActivity('waiting');
        })
        .on(RoomEvent.ParticipantConnected, () => resync())
        .on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
          if (speakers.some((s) => !s.isLocal)) setActivity('speaking');
          else if (room.remoteParticipants.size > 0) setActivity('listening');
        })
        .on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
          if (topic !== UI_COMMAND_TOPIC) return;
          const cmd = parseUiCommand(new TextDecoder().decode(payload));
          if (cmd) setScreen((state) => applyCommand(state, cmd));
        })
        .on(RoomEvent.Reconnecting, () => setConnection('reconnecting'))
        .on(RoomEvent.Reconnected, () => {
          setConnection('live');
          resync();
        })
        .on(RoomEvent.Disconnected, () => {
          if (current()) reset();
        });

      room.registerTextStreamHandler(TRANSCRIPTION_TOPIC, (reader, { identity }) => {
        const who = identity === room.localParticipant.identity ? 'visitor' : 'agent';
        void (async () => {
          let text = '';
          for await (const chunk of reader) {
            if (!current()) return;
            text += chunk;
            if (text.trim()) setTranscript({ who, text });
          }
        })().catch(() => {}); // a stream cut by a disconnect: the caption just stops
      });

      // Started alongside the connection, with LiveKit's pre-connect buffer, so
      // the first words reach the agent.
      if (mic) publishMic(room, true);

      try {
        await room.connect(LIVEKIT_URL, token);
        await room.startAudio();
      } catch (err) {
        void room.disconnect();
        if (!current()) return; // the page hung up while connecting: not a failure
        reset();
        throw err;
      }
      if (!current()) return;
      setConnection('live');
      resync();
    },
    [amplitudeRef, publishMic, reset, stopAudio],
  );

  return { connection, activity, screen, micBlocked, micOn, transcript, amplitudeRef, connect, whenAgentReady, enableMic, setTalking, openTour, tell, hush, disconnect };
}
