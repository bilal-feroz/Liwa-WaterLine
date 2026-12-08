/**
 * Geometry of the pump dial. Angles are in degrees, measured clockwise from
 * twelve o'clock. The scale sweeps 240°, leaving a gap at the bottom for the
 * readout.
 */
export const SWEEP_START = -120;
export const SWEEP_END = 120;
const SWEEP = SWEEP_END - SWEEP_START;

export function angleForValue(value: number, min: number, max: number): number {
  const fraction = max === min ? 0 : (value - min) / (max - min);
  return SWEEP_START + Math.min(1, Math.max(0, fraction)) * SWEEP;
}

/** A point on a circle around the dial's centre. */
export function polar(cx: number, cy: number, radius: number, angle: number): { x: number; y: number } {
  const radians = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.sin(radians), y: cy - radius * Math.cos(radians) };
}

/** Angle of a pointer offset from the centre, −180 to 180. */
export function angleFromOffset(dx: number, dy: number): number {
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

export interface ValueFromAngle {
  angle: number;
  min: number;
  max: number;
  step: number;
  /** The value before this move, used to resolve the gap at the bottom. */
  previous: number;
}

/**
 * Turn a pointer angle into a runtime. Inside the bottom gap the needle stays
 * at whichever end it was already nearer, so it cannot jump from the maximum
 * to zero as a finger passes underneath.
 */
export function valueFromAngle({ angle, min, max, step, previous }: ValueFromAngle): number {
  let clamped = angle;
  if (angle > SWEEP_END || angle < SWEEP_START) {
    const nearerMax = previous - min > (max - min) / 2;
    clamped = nearerMax ? SWEEP_END : SWEEP_START;
  }
  const raw = min + ((clamped - SWEEP_START) / SWEEP) * (max - min);
  return Math.min(max, Math.max(min, Math.round(raw / step) * step));
}
