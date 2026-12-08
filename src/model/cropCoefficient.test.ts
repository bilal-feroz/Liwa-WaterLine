import { describe, expect, it } from 'vitest';
import { cropCoefficient } from './cropCoefficient';

describe('cropCoefficient', () => {
  it('matches the illustrative day: 50% cover gives 0.31', () => {
    expect(cropCoefficient(0.5)).toBeCloseTo(0.31, 10);
  });

  it('rises with ground cover', () => {
    expect(cropCoefficient(0.7)).toBeGreaterThan(cropCoefficient(0.4));
  });

  it('never goes below zero for very sparse cover', () => {
    expect(cropCoefficient(0)).toBe(0);
    expect(cropCoefficient(0.05)).toBe(0);
  });

  it('rejects cover given as a percentage or other invalid input', () => {
    expect(() => cropCoefficient(50)).toThrow(RangeError);
    expect(() => cropCoefficient(-0.1)).toThrow(RangeError);
    expect(() => cropCoefficient(Number.NaN)).toThrow(RangeError);
  });
});
