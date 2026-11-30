import { useEffect, useState } from 'react';

export interface CrossfadeLayer<T> {
  key: string;
  item: T;
  /** True while the layer plays its exit; it leaves the DOM `leaveMs` later. */
  leaving: boolean;
}

/**
 * Two-layer keyed crossfade: when `key` changes, the current layer is kept
 * and marked leaving while the new one mounts on top, and the leaving layer is
 * dropped once its exit has had time to play.
 *
 * This is what owns the slide key now. Keying the stage itself by slide id
 * remounted it outright, so the outgoing slide vanished in a single frame and
 * there was nothing left to animate out.
 *
 * The switch happens during render (React's "adjust state when a prop
 * changes" pattern) rather than in an effect, so no frame ever paints the old
 * slide as the current one.
 */
export function useCrossfade<T>(item: T, key: string, leaveMs: number): CrossfadeLayer<T>[] {
  const [layers, setLayers] = useState<CrossfadeLayer<T>[]>(() => [{ key, item, leaving: false }]);
  const [currentKey, setCurrentKey] = useState(key);

  if (key !== currentKey) {
    setCurrentKey(key);
    setLayers((previous) => [
      // Coming back to a slide that is still fading out replaces it, so two
      // layers never share a React key.
      ...previous.filter((layer) => layer.key !== key).map((layer) => ({ ...layer, leaving: true })),
      { key, item, leaving: false },
    ]);
  }

  const hasLeaving = layers.some((layer) => layer.leaving);
  useEffect(() => {
    if (!hasLeaving) return;
    const timer = window.setTimeout(() => setLayers((previous) => previous.filter((layer) => !layer.leaving)), leaveMs);
    return () => window.clearTimeout(timer);
  }, [hasLeaving, layers, leaveMs]);

  // The live layer always renders the newest item: the same slide id can
  // arrive with a fresher payload (an owner's edit in the dashboard preview).
  return layers.map((layer) => (layer.key === key && !layer.leaving ? { ...layer, item } : layer));
}
