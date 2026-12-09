import type { FarmLayout } from './layout';
import { between, seededRandom } from './random';

/** One bird's standing orders: the loop it flies and how it beats its wings. */
export interface BirdSpec {
  /** Centre of its loop over the ground, metres. */
  centreX: number;
  centreZ: number;
  /** Mean radius of the loop, metres. */
  radius: number;
  /** Height it holds above the worked ground, metres. */
  height: number;
  /** Turn rate in radians a second. The sign is the way round. */
  turn: number;
  /** Where on the loop it starts, radians. */
  phase: number;
  /** Wingtip to wingtip, metres. */
  span: number;
  /** Wing beats a second. */
  beat: number;
  /** 0 flaps all the time; 1 holds its wings out between short bursts. */
  glide: number;
}

/** A loop is not a compass circle: its radius swells and shrinks by this share. */
export const LOOP_WOBBLE = 0.16;
/** How far a bird rises and falls about its height along the loop, metres. */
export const LOOP_SWELL_M = 0.9;
/** Nothing flies lower than this: the tallest crowns stand at about nine metres. */
export const LOWEST_FLIGHT_M = 10.5;

const FLOCK_SIZE = 7;
const SOARERS = 3;
const FLOCK_SPEED_MPS = 9.5;
const SOAR_SPEED_MPS = 6.5;

/**
 * The birds over the farm: a small flock that keeps circling the grove, and
 * a few larger birds riding the warm air above it. Seeded, so the sky is the
 * same on the projector and on every phone.
 */
export function flock(layout: FarmLayout): BirdSpec[] {
  const random = seededRandom(7331);
  const span = Math.max(layout.halfX, layout.halfZ);
  const birds: BirdSpec[] = [];

  // The flock shares one loop. Each bird holds its own place in it.
  const loop = {
    centreX: layout.halfX * 0.2,
    centreZ: -layout.halfZ * 0.1,
    radius: span + 9,
    height: LOWEST_FLIGHT_M + 2.6,
    phase: between(random, 0, Math.PI * 2),
  };
  for (let i = 0; i < FLOCK_SIZE; i += 1) {
    const radius = loop.radius + between(random, -3, 3);
    birds.push({
      centreX: loop.centreX,
      centreZ: loop.centreZ,
      radius,
      height: loop.height + between(random, -1.4, 1.4),
      turn: FLOCK_SPEED_MPS / loop.radius,
      // Strung out along the loop, a few metres apart.
      phase: loop.phase - (i * between(random, 2.2, 4.2)) / loop.radius,
      span: between(random, 0.95, 1.1),
      beat: between(random, 4.6, 5.6),
      glide: 0,
    });
  }

  for (let i = 0; i < SOARERS; i += 1) {
    const radius = span * between(random, 0.75, 1.15) + i * 7;
    birds.push({
      centreX: between(random, -6, 6),
      centreZ: between(random, -8, 4),
      radius,
      height: between(random, 20, 23) + i * 5,
      // The two ride the same air, so they turn the same way at their own pace.
      turn: -SOAR_SPEED_MPS / radius,
      phase: between(random, 0, Math.PI * 2),
      span: between(random, 1.9, 2.2),
      beat: between(random, 2.3, 2.8),
      glide: 1,
    });
  }

  return birds;
}

/** The outline of one bird, wings level, half a span long from body to tip. */
export interface BirdShape {
  positions: number[];
  indices: number[];
}

/** Inside this distance of the spine a point belongs to the body and does not flap. */
export const BODY_HALF_WIDTH = 0.06;

/**
 * A bird as a handful of triangles: two wings with a wrist, a body with some
 * depth so it never vanishes edge on, and a fanned tail. It faces +Z with its
 * wings along X; the shader bends the wings and carries it round its loop.
 */
export function birdShape(): BirdShape {
  const positions: number[] = [];
  const indices: number[] = [];
  const point = (x: number, y: number, z: number) => positions.push(x, y, z) / 3 - 1;

  for (const side of [1, -1]) {
    const rootLead = point(side * 0.05, 0, 0.14);
    const rootTrail = point(side * 0.05, 0, -0.16);
    const wristLead = point(side * 0.48, 0, 0.2);
    const wristTrail = point(side * 0.46, 0, -0.1);
    const tip = point(side * 1, 0, -0.06);
    indices.push(rootLead, rootTrail, wristTrail, rootLead, wristTrail, wristLead, wristLead, wristTrail, tip);
  }

  const nose = point(0, 0, 0.36);
  const rump = point(0, 0, -0.32);
  const back = point(0, 0.06, 0.02);
  const belly = point(0, -0.06, 0.02);
  const left = point(-BODY_HALF_WIDTH, 0, 0.02);
  const right = point(BODY_HALF_WIDTH, 0, 0.02);
  for (const cap of [back, belly]) {
    indices.push(nose, cap, right, nose, left, cap, rump, right, cap, rump, cap, left);
  }

  const tailRoot = point(0, 0, -0.26);
  const tailLeft = point(-0.09, 0, -0.5);
  const tailRight = point(0.09, 0, -0.5);
  indices.push(tailRoot, tailLeft, tailRight);

  return { positions, indices };
}
