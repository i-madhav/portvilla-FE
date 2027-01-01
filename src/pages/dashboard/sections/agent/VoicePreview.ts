import { useCallback, useEffect, useRef, useState } from 'react';
import { presetPreviewUrl } from '../../lib/agentStack';

/** One audio element for all samples, so starting one stops the last. */
export function useVoicePreview() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => () => {
    audioRef.current?.pause();
    audioRef.current = null;
  }, []);

  const toggle = useCallback((id: string) => {
    audioRef.current?.pause();
    audioRef.current = null;
    setFailed(null);
    if (playing === id) {
      setPlaying(null);
      return;
    }
    const audio = new Audio(presetPreviewUrl(id));
    audioRef.current = audio;
    setPlaying(id);
    // A sample that was replaced rejects too; only the current one can fail.
    const settle = (didFail: boolean) => {
      if (audioRef.current !== audio) return;
      audioRef.current = null;
      setPlaying(null);
      if (didFail) setFailed(id);
    };
    audio.onended = () => settle(false);
    audio.onerror = () => settle(true);
    audio.play().catch(() => settle(true));
  }, [playing]);

  return { playing, failed, toggle };
}
