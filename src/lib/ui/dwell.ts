/**
 * How long something should stay on screen before moving on by itself: a
 * fixed beat to take it in, plus time per word, clamped so a one-liner does
 * not flash past and a paragraph does not stall.
 *
 * One formula, tuned per caller: a testimonial is *read* by the visitor, a
 * deck slide is *spoken* by the agent. Each passes its own numbers.
 */
export interface DwellConfig {
  baseMs: number;
  perWordMs: number;
  minMs: number;
  maxMs: number;
}

export function dwellFor(text: string, { baseMs, perWordMs, minMs, maxMs }: DwellConfig): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.min(maxMs, Math.max(minMs, baseMs + words * perWordMs));
}
