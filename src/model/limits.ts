/**
 * The ranges the block record accepts. The form refuses values outside them,
 * and a saved record is checked against the same numbers before it is used.
 */
export interface Range {
  min: number;
  max: number;
}

export const LIMITS = {
  palms: { min: 1, max: 5000 },
  spacingM: { min: 2, max: 15 },
  /** Below 15% cover the linear Kc relation gives no usable demand. */
  groundCover: { min: 0.15, max: 0.95 },
  flowLpm: { min: 1, max: 2000 },
  usualMinutes: { min: 1, max: 600 },
  runsPerDay: { min: 1, max: 6 },
  wellEcDsM: { min: 0, max: 80 },
  soilEceDsM: { min: 0, max: 150 },
  et0Mm: { min: 0, max: 15 },
} as const satisfies Record<string, Range>;

export function inRange(value: unknown, { min, max }: Range): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export function isWholeNumber(value: unknown, range: Range): value is number {
  return inRange(value, range) && Number.isInteger(value);
}
