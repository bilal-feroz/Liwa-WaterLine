import type { FarmLayout, Vec3 } from './layout';

/**
 * The block's plumbing, as lengths of pipe: from the pump down to a header
 * across the front, one lateral up each palm column, and a short spur to a
 * bubbler in every basin. Each length knows how far along the pipe it is from
 * the pump, so water can be shown arriving in the right order.
 */
export interface PipeRun {
  from: Vec3;
  to: Vec3;
  radius: number;
  /** Pipe metres between the pump and `from`. */
  start: number;
}

export interface Outlet {
  /** Index of the palm this bubbler waters. */
  palm: number;
  x: number;
  z: number;
  /** Pipe metres between the pump and this bubbler. */
  distance: number;
}

export interface Network {
  pipes: PipeRun[];
  /** One bubbler per palm, in palm order. */
  outlets: Outlet[];
  /** Pipe metres from the pump to the farthest bubbler. */
  reach: number;
  /** Radius of the earth basin around each palm, to the crest of its bank. */
  basinRadius: number;
  headerZ: number;
  /** Where the pump's discharge meets the ground. */
  source: Vec3;
  /** Where the tank's standpipe leaves the header. */
  feed: Vec3;
}

/** Pipe radii in metres. Drawn a little heavier than life so they read from the dunes. */
export const PIPE = { main: 0.075, lateral: 0.048, spur: 0.03 } as const;

/** The tank's standpipe, relative to the middle of the tank. */
export const TANK_FEED = { x: 0.34, z: -0.74 } as const;

const LATERAL_OFFSET_M = 1.05;
const BUBBLER_OFFSET_M = 0.72;
/** How far in front of the pump its discharge pipe goes into the ground. */
export const DISCHARGE_M = 1.05;
const LATERAL_OVERRUN_M = 1.1;

export function pipeNetwork(layout: FarmLayout): Network {
  const { columns, palms, pump, tank, crownRadius } = layout;
  const [px, , pz] = pump;
  const headerZ = tank[2] + TANK_FEED.z;
  const sourceZ = pz + DISCHARGE_M;

  const pipes: PipeRun[] = [];
  const outlets: Outlet[] = [];

  const drop = Math.abs(headerZ - sourceZ);
  pipes.push({ from: [px, PIPE.main, sourceZ], to: [px, PIPE.main, headerZ], radius: PIPE.main, start: 0 });

  const laterals = columns.map((x) => x + LATERAL_OFFSET_M);
  const farX = Math.min(px, ...laterals);
  pipes.push({ from: [px, PIPE.main, headerZ], to: [farX, PIPE.main, headerZ], radius: PIPE.main, start: drop });

  columns.forEach((columnX, c) => {
    const x = laterals[c] ?? columnX;
    const inColumn = palms.map((site, index) => ({ site, index })).filter(({ site }) => site.x === columnX);
    if (inColumn.length === 0) return;

    const atHeader = drop + Math.abs(px - x);
    const endZ = Math.min(...inColumn.map(({ site }) => site.z)) - LATERAL_OVERRUN_M;
    pipes.push({ from: [x, PIPE.lateral, headerZ], to: [x, PIPE.lateral, endZ], radius: PIPE.lateral, start: atHeader });

    for (const { site, index } of inColumn) {
      const atSpur = atHeader + Math.abs(headerZ - site.z);
      const bubblerX = site.x + BUBBLER_OFFSET_M;
      pipes.push({ from: [x, PIPE.spur, site.z], to: [bubblerX, PIPE.spur, site.z], radius: PIPE.spur, start: atSpur });
      outlets.push({ palm: index, x: bubblerX, z: site.z, distance: atSpur + Math.abs(x - bubblerX) });
    }
  });

  outlets.sort((a, b) => a.palm - b.palm);

  return {
    pipes,
    outlets,
    reach: Math.max(0, ...outlets.map((outlet) => outlet.distance)),
    basinRadius: Math.min(2, Math.max(0.9, crownRadius * 0.55)),
    headerZ,
    source: [px, 0, sourceZ],
    feed: [tank[0] + TANK_FEED.x, 0, headerZ],
  };
}

/** Length of one pipe, metres. */
export function pipeLength({ from, to }: PipeRun): number {
  return Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
}
