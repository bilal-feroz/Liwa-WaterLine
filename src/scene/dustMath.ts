import { seededRandom } from './random';

/** The box of air round the camera that carries dust: width, height and depth in metres. */
export const DUST_BOX_M = [64, 7, 64] as const;

/**
 * How many screen pixels one metre covers when it is one metre from the
 * camera. Points are sized in pixels, so the shader needs this to keep a
 * mote the same size in the world at any window height or lens.
 */
export function pixelsPerMetre(viewHeightPx: number, fovDeg: number): number {
  if (!(viewHeightPx > 0) || !(fovDeg > 0) || fovDeg >= 180) return 0;
  return viewHeightPx / (2 * Math.tan((fovDeg * Math.PI) / 360));
}

/**
 * A place in the box and a number of its own for each mote, all from 0 to 1,
 * four values a mote. Seeded, so the air is the same on every screen.
 */
export function moteSeeds(count: number, seed = 1907): Float32Array {
  const random = seededRandom(seed);
  const seeds = new Float32Array(Math.max(0, Math.floor(count)) * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = random();
  return seeds;
}
