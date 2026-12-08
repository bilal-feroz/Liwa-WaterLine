import { clampOrbit, type Orbit } from './orbitMath';

/**
 * What the hand has asked of the camera on top of the current shot. The rig
 * reads it every frame and eases toward it, so input never has to wait for a
 * render.
 */
export const orbitGoal: Orbit = { yaw: 0, pitch: 0, zoom: 1 };

/** Seconds on the scene clock when the camera was last touched. */
let touchedAt = -Infinity;

function settle(next: Orbit, now: number): void {
  Object.assign(orbitGoal, clampOrbit(next));
  touchedAt = now;
}

/**
 * A drag across the view. The scene follows the hand: pulling it right turns
 * the camera left about its target, pulling it down lifts the camera.
 */
export function turnOrbit(dxPx: number, dyPx: number, viewPx: number, now: number): void {
  const size = Math.max(viewPx, 1);
  settle(
    {
      yaw: orbitGoal.yaw - (dxPx / size) * Math.PI,
      pitch: orbitGoal.pitch + (dyPx / size) * 1.7,
      zoom: orbitGoal.zoom,
    },
    now,
  );
}

/** Step in (below 1) or out (above 1). */
export function zoomOrbit(factor: number, now: number): void {
  if (!(factor > 0)) return;
  settle({ ...orbitGoal, zoom: orbitGoal.zoom * factor }, now);
}

/** Back to the shot as it was framed. */
export function resetOrbit(): void {
  orbitGoal.yaw = 0;
  orbitGoal.pitch = 0;
  orbitGoal.zoom = 1;
  touchedAt = -Infinity;
}

/** How long the camera has been left alone, seconds. */
export function orbitIdleFor(now: number): number {
  return now - touchedAt;
}

/** True once the hand has moved the camera off the shot. */
export function orbitTurned(): boolean {
  return orbitGoal.yaw !== 0 || orbitGoal.pitch !== 0 || orbitGoal.zoom !== 1;
}
