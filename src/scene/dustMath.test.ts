import { describe, expect, it } from 'vitest';
import { moteSeeds, pixelsPerMetre } from './dustMath';

describe('pixelsPerMetre', () => {
  it('is half the view height for a ninety degree lens', () => {
    expect(pixelsPerMetre(900, 90)).toBeCloseTo(450, 6);
  });

  it('grows with the window and with a longer lens', () => {
    expect(pixelsPerMetre(1800, 40)).toBeCloseTo(2 * pixelsPerMetre(900, 40), 6);
    expect(pixelsPerMetre(900, 30)).toBeGreaterThan(pixelsPerMetre(900, 50));
  });

  it('gives nothing for a view or a lens that cannot be', () => {
    expect(pixelsPerMetre(0, 40)).toBe(0);
    expect(pixelsPerMetre(900, 0)).toBe(0);
    expect(pixelsPerMetre(900, 180)).toBe(0);
    expect(pixelsPerMetre(Number.NaN, 40)).toBe(0);
  });
});

describe('moteSeeds', () => {
  it('gives four values a mote, all from 0 up to 1', () => {
    const seeds = moteSeeds(200);
    expect(seeds.length).toBe(800);
    for (const value of seeds) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('is the same air every time, and different air for a different seed', () => {
    expect(Array.from(moteSeeds(50))).toEqual(Array.from(moteSeeds(50)));
    expect(Array.from(moteSeeds(50, 2))).not.toEqual(Array.from(moteSeeds(50)));
  });

  it('spreads the motes through the box rather than bunching them', () => {
    const seeds = moteSeeds(400);
    const halves = [0, 0, 0];
    for (let i = 0; i < seeds.length; i += 4) {
      for (let axis = 0; axis < 3; axis += 1) if ((seeds[i + axis] ?? 0) < 0.5) halves[axis] = (halves[axis] ?? 0) + 1;
    }
    for (const count of halves) {
      expect(count).toBeGreaterThan(150);
      expect(count).toBeLessThan(250);
    }
  });

  it('gives none when asked for none', () => {
    expect(moteSeeds(0).length).toBe(0);
    expect(moteSeeds(-3).length).toBe(0);
  });
});
