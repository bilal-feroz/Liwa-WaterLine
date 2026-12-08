import type { CameraShot } from '../state/appState';
import type { FarmLayout, Vec3 } from './layout';

export interface Shot {
  position: Vec3;
  target: Vec3;
  /** Vertical field of view, degrees. */
  fov: number;
}

/**
 * The exhibit's three fixed camera moves:
 * dunes (arrive over Liwa), grove (drop to pump height), tank (the waterline).
 */
export function cameraShots(layout: FarmLayout): Record<CameraShot, Shot> {
  const { halfX, halfZ, tank } = layout;
  const [tx, , tz] = tank;

  return {
    dunes: {
      position: [halfX + 34, 30, halfZ + 44],
      target: [-2, 2, -12],
      fov: 36,
    },
    grove: {
      position: [halfX - 9, 1.8, halfZ + 13],
      target: [halfX - 15, 3.4, 0],
      fov: 50,
    },
    tank: {
      position: [tx - 1.9, 2.35, tz + 9.4],
      target: [tx + 0.5, 1.85, tz],
      fov: 36,
    },
  };
}

export const SHOT_LABELS: Record<CameraShot, string> = {
  dunes: 'Dunes',
  grove: 'Grove',
  tank: 'Tank',
};

export const SHOT_ORDER: readonly CameraShot[] = ['dunes', 'grove', 'tank'];
