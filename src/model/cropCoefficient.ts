/**
 * Crop coefficient (Kc) for date palm from fractional ground cover.
 *
 *   Kc = 0.78 × cover − 0.08
 *
 * Published relationship for commercial date farms in Abu Dhabi:
 * Al-Muaini et al. (2019), Chronica Horticulturae 59(4), p. 33.
 */
export const KC_SLOPE = 0.78;
export const KC_OFFSET = 0.08;

/**
 * @param groundCover fraction of the block shaded by palm crowns, 0 to 1
 */
export function cropCoefficient(groundCover: number): number {
  if (!Number.isFinite(groundCover) || groundCover < 0 || groundCover > 1) {
    throw new RangeError(`Ground cover must be a fraction between 0 and 1, got ${groundCover}`);
  }
  // Very sparse cover would give a negative Kc; demand cannot be negative.
  return Math.max(0, KC_SLOPE * groundCover - KC_OFFSET);
}
