import { describe, expect, it } from 'vitest';
import { roundRuntime, valveRuntimeMinutes } from './runtime';

describe('valveRuntimeMinutes', () => {
  it('matches the illustrative day: 119.04 L × 20 palms ÷ 60 L/min = 39.68 min', () => {
    const minutes = valveRuntimeMinutes({ litresPerPalm: 119.04, palms: 20, flowLpm: 60 });
    expect(minutes).toBeCloseTo(39.68, 6);
  });

  it('halves when the flow doubles', () => {
    const slow = valveRuntimeMinutes({ litresPerPalm: 120, palms: 20, flowLpm: 60 });
    const fast = valveRuntimeMinutes({ litresPerPalm: 120, palms: 20, flowLpm: 120 });
    expect(fast).toBeCloseTo(slow / 2, 10);
  });

  it('rejects a missing flow reading rather than dividing by zero', () => {
    expect(() => valveRuntimeMinutes({ litresPerPalm: 120, palms: 20, flowLpm: 0 })).toThrow(RangeError);
  });

  it('rejects a fractional palm count', () => {
    expect(() => valveRuntimeMinutes({ litresPerPalm: 120, palms: 19.5, flowLpm: 60 })).toThrow(RangeError);
  });
});

describe('roundRuntime', () => {
  it('rounds 39.68 to 40 for the run', () => {
    expect(roundRuntime(39.68)).toBe(40);
  });

  it('can round to a coarser timer step', () => {
    expect(roundRuntime(37.4, 5)).toBe(35);
    expect(roundRuntime(37.6, 5)).toBe(40);
  });
});
