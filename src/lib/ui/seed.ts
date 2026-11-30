/**
 * String → deterministic numbers in [0, 1).
 *
 * Every procedural element on a slide is seeded by the slide id (or an entry
 * key), so the same slide draws the same art on every device and every visit.
 * No `Math.random()` at render time: a ground that reshuffled on each remount
 * would read as a glitch, and two viewers of one deck would see two decks.
 *
 * FNV-1a folds the string into 32 bits; mulberry32 stretches that into a
 * sequence. Neither is cryptographic, and neither needs to be.
 */
export function seeded(seed: string, count: number): number[] {
  let state = fnv1a(seed);
  const values: number[] = [];

  for (let i = 0; i < count; i += 1) {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    values.push(((t ^ (t >>> 14)) >>> 0) / 4294967296);
  }

  return values;
}

/** One seeded pick from a fixed list — a shape, a tint. */
export function pick<T>(options: readonly T[], value: number): T {
  return options[Math.min(options.length - 1, Math.floor(value * options.length))];
}

function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
