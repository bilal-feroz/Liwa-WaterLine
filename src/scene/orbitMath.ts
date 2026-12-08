import type { Vec3 } from './layout';

/**
 * How far the camera has been turned away from a shot by hand. Zero is the
 * shot exactly as it was framed.
 */
export interface Orbit {
  /** Turn around the target, radians. Positive carries the camera round to its right. */
  yaw: number;
  /** Tilt, radians. Positive lifts the camera. */
  pitch: number;
  /** Distance from the target, as a multiple of the shot's own. */
  zoom: number;
}

export const NO_ORBIT: Readonly<Orbit> = { yaw: 0, pitch: 0, zoom: 1 };

export const MIN_ZOOM = 0.42;
export const MAX_ZOOM = 2.1;
export const MAX_PITCH = 1.25;
/** The camera never looks along the ground, or straight down. */
const MIN_ELEVATION = 0.05;
const MAX_ELEVATION = 1.42;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The same turn, brought into the half circle either side of the shot. */
export function nearestTurn(yaw: number): number {
  const turn = Math.PI * 2;
  return yaw - Math.round(yaw / turn) * turn;
}

export function clampOrbit(orbit: Orbit): Orbit {
  return {
    yaw: orbit.yaw,
    pitch: clamp(orbit.pitch, -MAX_PITCH, MAX_PITCH),
    zoom: clamp(orbit.zoom, MIN_ZOOM, MAX_ZOOM),
  };
}

/**
 * Where the camera stands once a shot has been turned, tilted and zoomed
 * about its target. A shot that already looks up from below, or down from
 * high above, keeps its own angle as the limit.
 */
export function orbitPosition(position: Vec3, target: Vec3, orbit: Orbit): Vec3 {
  const dx = position[0] - target[0];
  const dy = position[1] - target[1];
  const dz = position[2] - target[2];
  const flat = Math.hypot(dx, dz);

  const radius = Math.hypot(flat, dy) * clamp(orbit.zoom, MIN_ZOOM, MAX_ZOOM);
  const framed = Math.atan2(dy, flat);
  const elevation = clamp(
    framed + orbit.pitch,
    Math.min(framed, MIN_ELEVATION),
    Math.max(framed, MAX_ELEVATION),
  );
  const azimuth = Math.atan2(dx, dz) + orbit.yaw;

  return [
    target[0] + Math.sin(azimuth) * Math.cos(elevation) * radius,
    target[1] + Math.sin(elevation) * radius,
    target[2] + Math.cos(azimuth) * Math.cos(elevation) * radius,
  ];
}
