import { describe, expect, it } from 'vitest';
import { GOLDEN_HOUR, sunVector } from './atmosphere';

describe('sunVector', () => {
  it('is a unit vector', () => {
    for (const [azimuth, elevation] of [
      [0, 0],
      [-26, 15],
      [140, 62],
    ] as const) {
      expect(Math.hypot(...sunVector(azimuth, elevation))).toBeCloseTo(1, 12);
    }
  });

  it('puts azimuth 0 over the dunes behind the farm', () => {
    const [x, y, z] = sunVector(0, 0);
    expect(x).toBeCloseTo(0, 12);
    expect(y).toBeCloseTo(0, 12);
    expect(z).toBeCloseTo(-1, 12);
  });

  it('turns toward the yard as azimuth grows, and up with elevation', () => {
    expect(sunVector(90, 0)[0]).toBeCloseTo(1, 12);
    expect(sunVector(0, 90)[1]).toBeCloseTo(1, 12);
  });
});

describe('GOLDEN_HOUR', () => {
  it('keeps the sun above the horizon and behind the farm', () => {
    const [, y, z] = GOLDEN_HOUR.sun;
    expect(y).toBeGreaterThan(0.1);
    expect(z).toBeLessThan(0);
  });
});
