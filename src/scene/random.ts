/**
 * Small seeded generator (mulberry32). The orchard must look the same on the
 * judge's phone and on the projector, so nothing uses Math.random().
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value between min and max from the next random number. */
export function between(random: () => number, min: number, max: number): number {
  return min + random() * (max - min);
}
