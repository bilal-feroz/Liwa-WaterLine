import { describe, expect, it } from 'vitest';
import { easedBetween, easeOutCubic } from './easing';

describe('easeOutCubic', () => {
  it('starts at 0 and ends at 1', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it('is ahead of a straight line all the way', () => {
    for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      expect(easeOutCubic(t)).toBeGreaterThan(t);
    }
  });

  it('never goes backwards', () => {
    let last = 0;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const now = easeOutCubic(t);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });

  it('holds its ends for a time outside the change', () => {
    expect(easeOutCubic(-2)).toBe(0);
    expect(easeOutCubic(3)).toBe(1);
  });
});

describe('easedBetween', () => {
  it('starts on one value and lands exactly on the other', () => {
    expect(easedBetween(3000, 2220, 0)).toBe(3000);
    expect(easedBetween(3000, 2220, 1)).toBe(2220);
    expect(easedBetween(3000, 2220, 1.7)).toBe(2220);
    expect(easedBetween(3000, 2220, -1)).toBe(3000);
  });

  it('stays between the two on the way, going up or down', () => {
    for (const progress of [0.1, 0.4, 0.8]) {
      const down = easedBetween(3000, 2220, progress);
      expect(down).toBeLessThan(3000);
      expect(down).toBeGreaterThan(2220);
      const up = easedBetween(0, 780, progress);
      expect(up).toBeGreaterThan(0);
      expect(up).toBeLessThan(780);
    }
  });

  it('has covered most of the change by half time', () => {
    expect(easedBetween(0, 100, 0.5)).toBeCloseTo(87.5, 6);
  });

  it('does not move when there is nothing to change', () => {
    expect(easedBetween(50, 50, 0.3)).toBe(50);
  });

  it('treats a time that is not a number as not started', () => {
    expect(easedBetween(10, 20, Number.NaN)).toBe(10);
  });
});
