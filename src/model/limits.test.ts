import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import { inRange, isWholeNumber, LIMITS } from './limits';

describe('inRange', () => {
  it('accepts both ends of the range', () => {
    expect(inRange(1, LIMITS.palms)).toBe(true);
    expect(inRange(5000, LIMITS.palms)).toBe(true);
  });

  it('rejects values outside the range', () => {
    expect(inRange(0, LIMITS.palms)).toBe(false);
    expect(inRange(5001, LIMITS.palms)).toBe(false);
  });

  it('rejects anything that is not a finite number', () => {
    expect(inRange('20', LIMITS.palms)).toBe(false);
    expect(inRange(null, LIMITS.palms)).toBe(false);
    expect(inRange(Number.NaN, LIMITS.palms)).toBe(false);
    expect(inRange(Number.POSITIVE_INFINITY, LIMITS.flowLpm)).toBe(false);
  });
});

describe('isWholeNumber', () => {
  it('rejects fractions of a palm', () => {
    expect(isWholeNumber(20, LIMITS.palms)).toBe(true);
    expect(isWholeNumber(20.5, LIMITS.palms)).toBe(false);
  });
});

describe('LIMITS', () => {
  it('admit the brief’s example block', () => {
    expect(isWholeNumber(BLOCK_A.palms, LIMITS.palms)).toBe(true);
    expect(inRange(BLOCK_A.rowSpacingM, LIMITS.spacingM)).toBe(true);
    expect(inRange(BLOCK_A.palmSpacingM, LIMITS.spacingM)).toBe(true);
    expect(inRange(BLOCK_A.groundCover, LIMITS.groundCover)).toBe(true);
    expect(inRange(BLOCK_A.flowLpm, LIMITS.flowLpm)).toBe(true);
    expect(isWholeNumber(BLOCK_A.usualMinutes, LIMITS.usualMinutes)).toBe(true);
    expect(isWholeNumber(BLOCK_A.runsPerDay, LIMITS.runsPerDay)).toBe(true);
  });

  it('admit the example week of ET0', () => {
    for (const day of TRIAL_WEEK_WEATHER) expect(inRange(day.et0Mm, LIMITS.et0Mm)).toBe(true);
  });
});
