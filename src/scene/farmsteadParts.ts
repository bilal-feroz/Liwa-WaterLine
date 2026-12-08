import { ALONG_X, box, tube, type Part } from './assemble';
import type { Vec3 } from './layout';
import { between, seededRandom } from './random';

/**
 * The farmyard, as lists of plain shapes in metres from each thing's own
 * footprint. Nothing here is a downloaded model: a house, a shelter and a
 * pickup are a few dozen boxes each, which is all they need at this scale.
 */
const PLASTER = '#e2cba6';
const PLASTER_SHADE = '#c9ad84';
const TRIM = '#f0e3c8';
const WOOD = '#6a4a30';
const SHUTTER = '#2f6e68';
const GLASS = '#1d3b40';
const STEEL = '#5b686c';

/** Dry palm fronds, from fresh-cut straw to weathered brown. */
const FROND_TONES = ['#b99560', '#a7814c', '#c4a26c', '#8f6c40', '#9c7746'] as const;
const pick = (random: () => number) => FROND_TONES[Math.floor(random() * FROND_TONES.length)] ?? FROND_TONES[0];

export const HOUSE = { width: 6.6, height: 3.1, depth: 4.8 } as const;

/** The farm store: one flat-roofed room with a door and a window facing the block. */
export function houseParts(): Part[] {
  const { width: w, height: h, depth: d } = HOUSE;
  const front = d / 2;
  const side = w / 2;

  return [
    box([w, h, d], PLASTER, [0, h / 2, 0]),
    box([w + 0.12, 0.45, d + 0.12], PLASTER_SHADE, [0, 0.225, 0]),
    box([w - 0.2, 0.06, d - 0.2], '#b79d78', [0, h + 0.03, 0]),

    // Parapet round the roof
    box([w + 0.1, 0.42, 0.18], PLASTER, [0, h + 0.21, front - 0.04]),
    box([w + 0.1, 0.42, 0.18], PLASTER, [0, h + 0.21, -front + 0.04]),
    box([0.18, 0.42, d + 0.1], PLASTER, [side - 0.04, h + 0.21, 0]),
    box([0.18, 0.42, d + 0.1], PLASTER, [-side + 0.04, h + 0.21, 0]),

    // Door, with a step and a shade over it
    box([1.16, 2.2, 0.05], TRIM, [-1.3, 1.3, front + 0.01]),
    box([1, 2.05, 0.08], WOOD, [-1.3, 1.25, front + 0.02]),
    box([0.06, 0.06, 0.06], '#d9a441', [-0.95, 1.25, front + 0.08]),
    box([1.6, 0.16, 0.6], '#b6ab95', [-1.3, 0.08, front + 0.3]),
    box([1.9, 0.07, 1], '#8f6c40', [-1.3, 2.55, front + 0.5], [0.12, 0, 0]),

    // Window on the front, shutters open
    box([1.22, 1.12, 0.06], TRIM, [1.5, 1.8, front + 0.01]),
    box([1, 0.9, 0.07], GLASS, [1.5, 1.8, front + 0.02]),
    box([0.05, 0.9, 0.09], TRIM, [1.5, 1.8, front + 0.02]),
    box([0.5, 0.96, 0.05], SHUTTER, [0.72, 1.8, front + 0.04]),
    box([0.5, 0.96, 0.05], SHUTTER, [2.28, 1.8, front + 0.04]),

    // Window on the side that faces the yard
    box([0.06, 1.12, 1.22], TRIM, [side + 0.01, 1.8, 0.7]),
    box([0.07, 0.9, 1], GLASS, [side + 0.02, 1.8, 0.7]),
    box([0.09, 0.9, 0.05], TRIM, [side + 0.02, 1.8, 0.7]),

    // Air conditioner and the roof tank every house here has
    box([0.32, 0.5, 0.78], '#d6d1c4', [side + 0.17, 2.3, -1.3]),
    box([0.02, 0.36, 0.6], '#8f8b80', [side + 0.335, 2.3, -1.3]),
    box([1.3, 0.12, 1.3], STEEL, [1.9, h + 0.5, -1]),
    tube(0.58, 1.05, '#efe9da', [1.9, h + 1.08, -1], undefined, 16),
    tube([0.2, 0.58], 0.16, '#e2dccb', [1.9, h + 1.68, -1], undefined, 16),
  ];
}

export const SHELTER = { width: 5.4, depth: 3.4, height: 2.5 } as const;

/** An arish: a shade of palm trunks and fronds, open to the block, with a rug under it. */
export function shelterParts(seed = 11): Part[] {
  const random = seededRandom(seed);
  const { width, depth, height } = SHELTER;
  const parts: Part[] = [];

  for (const x of [-width / 2 + 0.3, 0, width / 2 - 0.3]) {
    for (const z of [-depth / 2 + 0.2, depth / 2 - 0.2]) {
      parts.push(tube([0.075, 0.095], height, '#7a5a3c', [x, height / 2, z], undefined, 7));
    }
    parts.push(box([0.09, 0.09, depth], '#6b4d33', [x, height, 0]));
  }
  parts.push(box([width, 0.1, 0.1], '#6b4d33', [0, height - 0.06, -depth / 2 + 0.2]));
  parts.push(box([width, 0.1, 0.1], '#6b4d33', [0, height - 0.06, depth / 2 - 0.2]));

  // Fronds laid across the beams, none quite straight.
  const slat = 0.21;
  const roofSlats = Math.ceil((width + 0.5) / slat);
  for (let i = 0; i < roofSlats; i += 1) {
    parts.push(
      box(
        [slat * 0.94, between(random, 0.06, 0.11), depth + between(random, 0.5, 1)],
        pick(random),
        [-(width + 0.5) / 2 + (i + 0.5) * slat, height + between(random, 0.08, 0.13), between(random, -0.1, 0.1)],
        [between(random, -0.025, 0.025), between(random, -0.04, 0.04), 0],
      ),
    );
  }

  // A frond wall on the side the wind comes from.
  const wallSlats = Math.ceil(width / slat);
  for (let i = 0; i < wallSlats; i += 1) {
    const tall = between(random, 1.75, 2.25);
    parts.push(box([slat * 0.92, tall, 0.05], pick(random), [-width / 2 + (i + 0.5) * slat, tall / 2, -depth / 2 + 0.12]));
  }

  // Rug, cushions and a few crates of dates.
  parts.push(box([3.8, 0.03, 2.3], '#8a3a2c', [0, 0.016, 0.15]));
  parts.push(box([3.3, 0.034, 1.8], '#c9a36a', [0, 0.018, 0.15]));
  parts.push(box([2.9, 0.038, 1.4], '#8a3a2c', [0, 0.02, 0.15]));
  parts.push(box([1.3, 0.2, 0.5], SHUTTER, [-1.1, 0.13, -0.95]));
  parts.push(box([1.3, 0.2, 0.5], '#b5523a', [0.5, 0.13, -0.95]));
  parts.push(...crateStack([2.05, 0, -0.7], 3, 21));
  parts.push(...crateStack([2.1, 0, 0.1], 2, 22));
  return parts;
}

/** Date crates, stacked a little carelessly. */
export function crateStack(at: Vec3, count: number, seed: number): Part[] {
  const random = seededRandom(seed);
  const parts: Part[] = [];
  for (let i = 0; i < count; i += 1) {
    const turn = between(random, -0.18, 0.18);
    const y = at[1] + 0.16 + i * 0.31;
    parts.push(box([0.6, 0.3, 0.42], '#c58d4a', [at[0], y, at[2]], [0, turn, 0]));
    parts.push(box([0.62, 0.05, 0.44], '#9c6b34', [at[0], y + 0.1, at[2]], [0, turn, 0]));
    parts.push(box([0.5, 0.04, 0.32], '#5b3420', [at[0], y + 0.14, at[2]], [0, turn, 0]));
  }
  return parts;
}

export const PICKUP = { length: 5, width: 1.8 } as const;

/** The farm pickup, nose toward +z. */
export function pickupParts(): Part[] {
  const white = '#f1ede4';
  const dark = '#22282a';
  const glass = '#1c2b30';
  const parts: Part[] = [];

  for (const x of [-0.84, 0.84]) {
    for (const z of [-1.5, 1.55]) {
      parts.push(tube(0.37, 0.27, '#1b1b1b', [x, 0.37, z], ALONG_X, 16));
      parts.push(tube(0.2, 0.285, '#b9b6ad', [x, 0.37, z], ALONG_X, 10));
    }
  }

  parts.push(
    box([1.74, 0.5, 4.9], white, [0, 0.74, 0]),
    box([1.7, 0.2, 1.3], white, [0, 1.07, 1.75]),
    box([1.66, 0.72, 1.7], white, [0, 1.33, 0.32]),
    box([1.5, 0.5, 0.06], glass, [0, 1.4, 1.16], [-0.32, 0, 0]),
    box([1.4, 0.42, 0.05], glass, [0, 1.41, -0.54]),
    box([0.05, 0.42, 1.25], glass, [0.835, 1.41, 0.36]),
    box([0.05, 0.42, 1.25], glass, [-0.835, 1.41, 0.36]),

    // Load bed
    box([0.08, 0.42, 1.95], white, [0.83, 1.18, -1.47]),
    box([0.08, 0.42, 1.95], white, [-0.83, 1.18, -1.47]),
    box([1.74, 0.42, 0.08], white, [0, 1.18, -2.41]),
    box([1.58, 0.04, 1.86], '#8f8b80', [0, 1.0, -1.47]),

    box([1.8, 0.16, 0.14], dark, [0, 0.55, 2.5]),
    box([1.8, 0.16, 0.14], dark, [0, 0.55, -2.5]),
    box([0.9, 0.2, 0.05], dark, [0, 0.95, 2.455]),
    box([0.3, 0.14, 0.05], '#fff3cc', [0.62, 0.95, 2.455]),
    box([0.3, 0.14, 0.05], '#fff3cc', [-0.62, 0.95, 2.455]),
    box([0.16, 0.2, 0.05], '#a82b1f', [0.76, 0.95, -2.455]),
    box([0.16, 0.2, 0.05], '#a82b1f', [-0.76, 0.95, -2.455]),
    box([0.16, 0.1, 0.07], dark, [0.96, 1.32, 1.02]),
    box([0.16, 0.1, 0.07], dark, [-0.96, 1.32, 1.02]),
    ...crateStack([-0.35, 0.86, -1.1], 2, 31),
    ...crateStack([0.4, 0.86, -1.75], 1, 32),
  );
  return parts;
}

/**
 * A windbreak of upright palm fronds between two points on the ground, the
 * way farms here hold the sand off their outer rows.
 */
export function fenceParts(from: Vec3, to: Vec3, seed: number): Part[] {
  const random = seededRandom(seed);
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
  if (length === 0) return [];
  const dx = (to[0] - from[0]) / length;
  const dz = (to[2] - from[2]) / length;
  // Boxes are built along x, so turn them to face down the fence.
  const yaw = Math.atan2(-dz, dx);
  const parts: Part[] = [];

  const slat = 0.2;
  const slats = Math.floor(length / slat);
  for (let i = 0; i < slats; i += 1) {
    const along = (i + 0.5) * slat;
    const tall = between(random, 1.55, 2.15);
    const lean = between(random, -0.05, 0.05);
    parts.push(
      box(
        [slat * 0.9, tall, 0.05],
        pick(random),
        [from[0] + dx * along, tall / 2, from[2] + dz * along],
        [lean, yaw, between(random, -0.03, 0.03)],
      ),
    );
  }

  // Posts and two rails hold the fronds up.
  const span = 2.4;
  for (let along = 0; along <= length + 0.01; along += span) {
    parts.push(tube([0.05, 0.06], 1.9, '#7a5a3c', [from[0] + dx * along, 0.95, from[2] + dz * along], undefined, 6));
  }
  for (const y of [0.55, 1.35]) {
    parts.push(
      box(
        [length, 0.05, 0.04],
        '#6b4d33',
        [from[0] + (dx * length) / 2, y, from[2] + (dz * length) / 2],
        [0, yaw, 0],
      ),
    );
  }
  return parts;
}
