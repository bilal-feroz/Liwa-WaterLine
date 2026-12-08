/**
 * Daily water demand of one palm.
 *
 * Reference evapotranspiration (ET0) is a depth in millimetres. One millimetre
 * over one square metre is one litre, so depth × the ground area allotted to
 * each palm gives litres directly.
 */
export interface DemandInput {
  /** Crop coefficient, see cropCoefficient(). */
  kc: number;
  /** Reference evapotranspiration for the day, mm. */
  et0Mm: number;
  /** Ground area per palm, m² (row spacing × palm spacing). */
  areaM2: number;
}

export function palmDemandLitres({ kc, et0Mm, areaM2 }: DemandInput): number {
  if (kc < 0 || et0Mm < 0 || areaM2 <= 0) {
    throw new RangeError('Demand needs kc >= 0, ET0 >= 0 and a positive area per palm');
  }
  return kc * et0Mm * areaM2;
}

/**
 * Irrigation allowance from the Abu Dhabi trial: apply 1.5 × the modelled
 * demand. The factor already includes salt leaching (Al-Muaini et al. 2019,
 * Agricultural Water Management), so no further leaching fraction is added
 * on top. Whether it suits a given block is a local review, not a constant.
 */
export const STUDY_ALLOWANCE = 1.5;

export function withAllowance(litres: number, factor: number = STUDY_ALLOWANCE): number {
  if (factor < 1) {
    throw new RangeError(`Allowance factor must be at least 1, got ${factor}`);
  }
  return litres * factor;
}
