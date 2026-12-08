import type { Vec3 } from './layout';

/**
 * The light the exhibit is shot in. The sky, the sun, the haze and the lamps
 * all read from one of these, so they cannot drift apart.
 */
export interface Atmosphere {
  /** Unit vector from the ground toward the sun. */
  sun: Vec3;
  sky: {
    zenith: string;
    mid: string;
    horizon: string;
    /** Warm scatter around the sun. */
    glow: string;
    disc: string;
    cloudLit: string;
    cloudShade: string;
  };
  /** Colour distance fades to. The sky's lowest band uses it too. */
  haze: string;
  hazeDensity: number;
  sunLight: { color: string; intensity: number };
  skyLight: { sky: string; ground: string; intensity: number };
  /** A weak lamp opposite the sun so shaded faces keep their shape. */
  fillLight: { color: string; intensity: number };
  exposure: number;
}

/**
 * Direction to the sun. Azimuth is measured from the dunes behind the farm
 * (-Z), positive toward the yard (+X). Elevation is degrees above the horizon.
 */
export function sunVector(azimuthDeg: number, elevationDeg: number): Vec3 {
  const azimuth = (azimuthDeg * Math.PI) / 180;
  const elevation = (elevationDeg * Math.PI) / 180;
  return [
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    -Math.cos(azimuth) * Math.cos(elevation),
  ];
}

/** Late afternoon over Liwa: a low sun behind the dunes and long shadows. */
export const GOLDEN_HOUR: Atmosphere = {
  sun: sunVector(-26, 14),
  sky: {
    zenith: '#123c4a',
    mid: '#4f8f93',
    horizon: '#f0b47c',
    glow: '#ffbf73',
    disc: '#fff3d6',
    cloudLit: '#ffd9a8',
    cloudShade: '#7f8f96',
  },
  haze: '#dba77c',
  hazeDensity: 0.0052,
  sunLight: { color: '#ffc27d', intensity: 3.6 },
  skyLight: { sky: '#a9cdd4', ground: '#c98850', intensity: 1.2 },
  fillLight: { color: '#c9d6d2', intensity: 0.7 },
  exposure: 1.02,
};
