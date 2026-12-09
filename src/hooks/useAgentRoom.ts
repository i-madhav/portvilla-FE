import { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';
import type { Participant, RemoteParticipant, RemoteTrack } from 'livekit-client';
import { UI_COMMAND_TOPIC, parseUiCommand } from '@app/lib/livekit/uiCommands';
import {
  INITIAL_SCREEN,
  SCREEN_ATTRIBUTE,
  applyCommand,
  parseScreenSnapshot,
  type ScreenState,
} from '@app/lib/livekit/screenState';

const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL ?? 'wss://portvilla-crjwmpba.livekit.cloud';

/** Where the room is. `reconnecting` keeps everything on screen while LiveKit recovers. */
export type AgentConnection = 'idle' | 'connecting' | 'live' | 'reconnecting';

/** What the visitor should understand the agent to be doing right now. */
export type AgentActivity = 'waiting' | 'listening' | 'speaking';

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
  /** 0–1, updated per animation frame. A ref so the indicator never re-renders the page. */
  amplitudeRef: React.MutableRefObject<number>;
  /**
   * Join with a minted token. Rejects if the room cannot be joined; the hook is idle again.
   * `mic: false` joins listen-only, for a page that asks first (decision 0009).
   */
  connect: (token: string, options?: { mic?: boolean }) => Promise<void>;
  /** Turn the microphone on in a live room. Call it from the visitor's tap. */
  enableMic: () => void;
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

  const ownAmplitudeRef = useRef(0);
  const amplitudeRef = options.amplitudeRef ?? ownAmplitudeRef;

  const roomRef = useRef<Room | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);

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

  const connect = useCallback(
    async (token: string, { mic = true }: { mic?: boolean } = {}) => {
      if (roomRef.current) return;
      const room = new Room();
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

  return { connection, activity, screen, micBlocked, micOn, amplitudeRef, connect, enableMic, disconnect };
}
