import { describe, expect, it } from 'vitest';
import { cropCoefficient } from './cropCoefficient';
import { palmDemandLitres, STUDY_ALLOWANCE, withAllowance } from './demand';

describe('palmDemandLitres', () => {
  it('matches the illustrative day: 0.31 × 4 mm × 64 m² = 79.36 L', () => {
    const litres = palmDemandLitres({ kc: cropCoefficient(0.5), et0Mm: 4, areaM2: 64 });
    expect(litres).toBeCloseTo(79.36, 6);
  });

  it('is zero on a day with no evaporative demand', () => {
    expect(palmDemandLitres({ kc: 0.31, et0Mm: 0, areaM2: 64 })).toBe(0);
  });

  it('rejects a block with no area per palm', () => {
    expect(() => palmDemandLitres({ kc: 0.31, et0Mm: 4, areaM2: 0 })).toThrow(RangeError);
  });
});

describe('withAllowance', () => {
  it('applies the 1.5 study factor by default', () => {
    expect(STUDY_ALLOWANCE).toBe(1.5);
    expect(withAllowance(79.36)).toBeCloseTo(119.04, 6);
  });

  it('accepts a locally reviewed factor', () => {
    expect(withAllowance(100, 1.2)).toBeCloseTo(120, 6);
  });

  it('refuses a factor that would under-irrigate', () => {
    expect(() => withAllowance(100, 0.9)).toThrow(RangeError);
  });
});
