/**
 * Turning pump minutes into a volume people can stand next to.
 *
 * The exhibit draws water as a column on a fixed 1 m² footprint, so 1,000 L
 * is exactly one metre of height.
 */
export const LITRES_PER_M3 = 1000;
export const TANK_FOOTPRINT_M2 = 1;

export function runLitres(minutes: number, flowLpm: number): number {
  if (minutes < 0) throw new RangeError(`Runtime cannot be negative, got ${minutes}`);
  if (flowLpm < 0) throw new RangeError(`Flow cannot be negative, got ${flowLpm}`);
  return minutes * flowLpm;
}

export function columnHeightM(litres: number, footprintM2: number = TANK_FOOTPRINT_M2): number {
  if (footprintM2 <= 0) throw new RangeError(`Footprint must be positive, got ${footprintM2}`);
  return litres / LITRES_PER_M3 / footprintM2;
}

/**
 * One palm's equal share of a volume pumped through a valve that feeds
 * `palms` of them. It is a share of the run, not a measure of what any one
 * palm took up.
 */
export function palmShareLitres(litres: number, palms: number): number {
  if (palms <= 0) throw new RangeError(`A block needs at least one palm, got ${palms}`);
  return litres / palms;
}

export type WaterlineDirection = 'less' | 'more' | 'same';

export interface Waterline {
  usualMinutes: number;
  chosenMinutes: number;
  /** chosen − usual. Negative when the dial is turned back. */
  differenceMinutes: number;
  direction: WaterlineDirection;
  usualLitres: number;
  chosenLitres: number;
  /** Water both schedules share: the lower of the two volumes. */
  baseLitres: number;
  /** The suspended slab: the absolute difference between the two schedules. */
  slabLitres: number;
  usualHeightM: number;
  baseHeightM: number;
  slabHeightM: number;
}

export interface WaterlineInput {
  usualMinutes: number;
  chosenMinutes: number;
  flowLpm: number;
  footprintM2?: number;
}

/**
 * Compare the usual run with the runtime chosen on the dial.
 * The slab is the difference between two schedules, not a measured saving.
 */
export function waterline({
  usualMinutes,
  chosenMinutes,
  flowLpm,
  footprintM2 = TANK_FOOTPRINT_M2,
}: WaterlineInput): Waterline {
  const usualLitres = runLitres(usualMinutes, flowLpm);
  const chosenLitres = runLitres(chosenMinutes, flowLpm);
  const baseLitres = Math.min(usualLitres, chosenLitres);
  const slabLitres = Math.abs(usualLitres - chosenLitres);
  const differenceMinutes = chosenMinutes - usualMinutes;

  return {
    usualMinutes,
    chosenMinutes,
    differenceMinutes,
    direction: differenceMinutes < 0 ? 'less' : differenceMinutes > 0 ? 'more' : 'same',
    usualLitres,
    chosenLitres,
    baseLitres,
    slabLitres,
    usualHeightM: columnHeightM(usualLitres, footprintM2),
    baseHeightM: columnHeightM(baseLitres, footprintM2),
    slabHeightM: columnHeightM(slabLitres, footprintM2),
  };
}
