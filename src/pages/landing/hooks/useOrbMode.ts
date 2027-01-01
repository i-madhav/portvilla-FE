import { useLayoutEffect } from 'react';
import { useOrbState, type OrbHandle, type OrbStateType } from '@app/hooks/useOrbState';

/**
 * A decorative orb's handle, held in one state (the feature card follows its
 * tab; the footer's orb speaks). Set before paint, so the orb never starts in
 * the wrong state.
 */
export function useOrbMode(mode: OrbStateType): OrbHandle {
  const orb = useOrbState();
  const { setIdle, setListening, setSpeaking, setDormant } = orb;
  useLayoutEffect(() => {
    ({ idle: setIdle, listening: setListening, speaking: setSpeaking, dormant: setDormant })[mode]();
  }, [mode, setIdle, setListening, setSpeaking, setDormant]);
  return orb;
}
