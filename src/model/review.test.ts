import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { reviewPlan } from './review';

const plan = { minutes: 40 };

describe('reviewPlan', () => {
  it('issues the reduction when well reading and drainage are known', () => {
    const review = reviewPlan(BLOCK_A, plan);
    expect(review.decision).toBe('issue');
    expect(review.minutes).toBe(40);
    expect(review.changeMinutes).toBe(-10);
    expect(review.blocking).toEqual([]);
  });

  it('holds the reduction when the well reading is missing', () => {
    const review = reviewPlan({ ...BLOCK_A, wellEcDsM: null }, plan);
    expect(review.decision).toBe('hold');
    expect(review.minutes).toBe(50);
    expect(review.plannedMinutes).toBe(40);
    expect(review.changeMinutes).toBe(0);
    expect(review.blocking).toEqual(['well-reading']);
  });

  it('holds the reduction when drainage is unknown', () => {
    const review = reviewPlan({ ...BLOCK_A, drainage: 'unknown' }, plan);
    expect(review.decision).toBe('hold');
    expect(review.blocking).toEqual(['drainage']);
  });

  it('holds the reduction when the operator reported dry palms', () => {
    const review = reviewPlan(BLOCK_A, plan, { dryPalms: true });
    expect(review.decision).toBe('hold');
    expect(review.minutes).toBe(50);
    expect(review.blocking).toEqual(['coverage']);
  });

  it('issues the reduction once the operator says every palm got water', () => {
    expect(reviewPlan(BLOCK_A, plan, { dryPalms: false }).decision).toBe('issue');
  });

  it('does not treat a well reading as a soil reading', () => {
    const review = reviewPlan({ ...BLOCK_A, soilEceDsM: null }, plan);
    expect(review.decision).toBe('issue');
    expect(review.advisory).toContain('soil-reading');
  });

  it('flags an estimated flow without stopping the plan', () => {
    const review = reviewPlan({ ...BLOCK_A, flowSource: 'estimate' }, plan);
    expect(review.decision).toBe('issue');
    expect(review.advisory).toContain('flow');
  });

  it('lets a longer run through even with unknowns, since it is not a cut', () => {
    const review = reviewPlan({ ...BLOCK_A, wellEcDsM: null }, { minutes: 55 });
    expect(review.decision).toBe('issue');
    expect(review.minutes).toBe(55);
    expect(review.blocking).toEqual(['well-reading']);
  });
});
