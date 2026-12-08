import type { CameraShot } from '../state/appState';
import type { FarmLayout, Vec3 } from './layout';

export interface Shot {
  position: Vec3;
  target: Vec3;
  /** Vertical field of view, degrees. */
  fov: number;
}

/** Where a camera stands to look at a point from a compass direction. */
function standOff(target: Vec3, azimuthDeg: number, distance: number, height: number): Vec3 {
  const azimuth = (azimuthDeg * Math.PI) / 180;
  // Azimuth 0 looks at the dunes behind the farm (-Z); the camera stands opposite.
  return [target[0] - Math.sin(azimuth) * distance, height, target[2] + Math.cos(azimuth) * distance];
}

/**
 * The exhibit's camera positions. Each is aimed so the low sun sits in the
 * clear sky between the headline and the readout, never behind the text.
 */
export function cameraShots(layout: FarmLayout): Record<CameraShot, Shot> {
  const { halfX, halfZ, tank, pump, pad } = layout;
  const [tx, , tz] = tank;
  const span = Math.max(halfX, halfZ);
  const padX = (pad.minX + pad.maxX) / 2;
  const padZ = (pad.minZ + pad.maxZ) / 2;
  const padRadius = Math.hypot(pad.maxX - pad.minX, pad.maxZ - pad.minZ) / 2;

  const dunesTarget: Vec3 = [padX * 0.45, 3.2, -halfZ * 0.4];
  const blockTarget: Vec3 = [padX - 3, 1.5, padZ];
  const groveTarget: Vec3 = [-halfX * 0.62, 3.3, halfZ * 0.08];
  const pumpTarget: Vec3 = [pump[0] - 0.8, 1.2, pump[2] - 0.6];

  return {
    // Arriving low over the sand: the farm small against the dunes and the sky.
    dunes: { position: standOff(dunesTarget, -34, span * 4.3, 13), target: dunesTarget, fov: 42 },
    // Looking down on the block and its yard: every palm, pipe and basin.
    block: { position: standOff(blockTarget, -38, padRadius * 1.6, padRadius * 1.08), target: blockTarget, fov: 38 },
    // Standing in front of the grove, looking through the trunks at the sun.
    grove: { position: standOff(groveTarget, -33, halfZ * 1.6, 1.8), target: groveTarget, fov: 50 },
    // At the pump pad, with the first palms behind it.
    pump: { position: standOff(pumpTarget, -62, 8.5, 2.6), target: pumpTarget, fov: 42 },
    // Eye to eye with the waterline.
    tank: { position: [tx - 1.9, 2.35, tz + 9.4], target: [tx + 0.5, 1.85, tz], fov: 36 },
  };
}

export const SHOT_LABELS: Record<CameraShot, string> = {
  dunes: 'Dunes',
  block: 'Block',
  grove: 'Grove',
  pump: 'Pump',
  tank: 'Tank',
};

export const SHOT_ORDER: readonly CameraShot[] = ['dunes', 'block', 'grove', 'pump', 'tank'];
