/** Quick off the mark, gentle on arrival. `t` runs from 0 to 1. */
export function easeOutCubic(t: number): number {
  const u = Math.min(Math.max(t, 0), 1);
  return 1 - (1 - u) ** 3;
}

/**
 * The value part-way through a change, `progress` from 0 to 1. It starts on
 * `from` and lands on `to` exactly, so a counter never stops a fraction short.
 */
export function easedBetween(from: number, to: number, progress: number): number {
  if (progress >= 1) return to;
  if (!(progress > 0)) return from;
  return from + (to - from) * easeOutCubic(progress);
}
