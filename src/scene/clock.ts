/**
 * Seconds since the scene opened, as one shared shader uniform. Every moving
 * thing in the desert (fronds, water, cloud, dust) reads the same value, so
 * they keep the same beat.
 */
export const sceneTime = { value: 0 };

/** How hard the wind blows, 0 to 1. Dropped for people who asked for less motion. */
export const sceneWind = { value: 1 };

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
