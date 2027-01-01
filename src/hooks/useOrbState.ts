import { useCallback, useRef } from 'react';

export type OrbStateType = 'idle' | 'listening' | 'speaking' | 'dormant';

/* The orb's size per state, which AgentOrb (pages/landing) eases toward. */
const STATE_SCALE: Record<OrbStateType, number> = {
  idle     : 1.00,
  listening: 1.15,
  speaking : 1.08,
  dormant  : 0.62,
};

export interface OrbHandle {
  /** Current logical state — AgentOrb shows a mock waveform while speaking with no real audio */
  stateRef       : React.MutableRefObject<OrbStateType>;
  /** Target scale multiplier (AgentOrb eases toward it) */
  targetScaleRef : React.MutableRefObject<number>;
  /**
   * Audio amplitude 0–1.
   * Set by the voice room (useAgentRoom) from the agent's audio; AgentOrb
   * shows a mock waveform while state === 'speaking' and this stays near 0.
   */
  amplitudeRef   : React.MutableRefObject<number>;

  /* State setters — safe to call from any React or LiveKit callback */
  setIdle      : () => void;
  setListening : () => void;
  setSpeaking  : () => void;
  setDormant   : () => void;
}

export function useOrbState(): OrbHandle {
  const stateRef       = useRef<OrbStateType>('idle');
  const targetScaleRef = useRef(STATE_SCALE.idle);
  const amplitudeRef   = useRef(0);

  const applyState = useCallback((next: OrbStateType) => {
    stateRef.current       = next;
    targetScaleRef.current = STATE_SCALE[next];
    if (next !== 'speaking') amplitudeRef.current = 0;
  }, []);

  const setIdle      = useCallback(() => applyState('idle'),      [applyState]);
  const setListening = useCallback(() => applyState('listening'), [applyState]);
  const setSpeaking  = useCallback(() => applyState('speaking'),  [applyState]);
  const setDormant   = useCallback(() => applyState('dormant'),   [applyState]);

  return { stateRef, targetScaleRef, amplitudeRef, setIdle, setListening, setSpeaking, setDormant };
}
