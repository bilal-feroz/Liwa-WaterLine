import { describe, expect, it } from 'vitest';
import { fbm, ridged, valueNoise } from './noise';

const samples = Array.from({ length: 400 }, (_, i) => [i * 0.37 - 60, i * 0.91 + 3] as const);

describe('valueNoise', () => {
  it('stays between 0 and 1', () => {
    for (const [x, z] of samples) {
      const n = valueNoise(x, z);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(1);
    }
  });

  it('gives the same value for the same place every time', () => {
    expect(valueNoise(12.3, -4.56)).toBe(valueNoise(12.3, -4.56));
  });

  it('is continuous: a small step is a small change', () => {
    for (const [x, z] of samples) {
      expect(Math.abs(valueNoise(x + 0.001, z) - valueNoise(x, z))).toBeLessThan(0.01);
    }
  });

  it('varies from place to place', () => {
    const values = samples.map(([x, z]) => valueNoise(x, z));
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.6);
  });
});

describe('fbm and ridged', () => {
  it('stay between 0 and 1', () => {
    for (const [x, z] of samples) {
      for (const n of [fbm(x, z), ridged(x, z)]) {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(1);
      }
    }
  });

  it('are deterministic', () => {
    expect(fbm(3.3, 9.1)).toBe(fbm(3.3, 9.1));
    expect(ridged(-7.2, 0.4)).toBe(ridged(-7.2, 0.4));
  });
});
