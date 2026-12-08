import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import { buildWeeklyPlan } from './weeklyPlan';

describe('buildWeeklyPlan', () => {
  it('reproduces the illustrative day from the brief', () => {
    const plan = buildWeeklyPlan(BLOCK_A, [{ date: '2026-12-14', et0Mm: 4 }]);
    expect(plan.kc).toBeCloseTo(0.31, 10);
    expect(plan.days[0]?.demandLitresPerPalm).toBeCloseTo(79.36, 6);
    expect(plan.days[0]?.allowedLitresPerPalm).toBeCloseTo(119.04, 6);
    expect(plan.exactMinutes).toBeCloseTo(39.68, 6);
    expect(plan.minutes).toBe(40);
  });

  it('gives Block A 40 minutes and 120 L per palm for the trial week', () => {
    const plan = buildWeeklyPlan(BLOCK_A, TRIAL_WEEK_WEATHER);
    expect(plan.startDate).toBe('2026-12-14');
    expect(plan.endDate).toBe('2026-12-20');
    expect(plan.runs).toBe(7);
    expect(plan.minutes).toBe(40);
    expect(plan.litresPerRun).toBe(2400);
    expect(plan.litresPerPalmPerRun).toBe(120);
  });

  it('sums the seven daily estimates rather than scaling one day', () => {
    const plan = buildWeeklyPlan(BLOCK_A, TRIAL_WEEK_WEATHER);
    const summed = plan.days.reduce((total, day) => total + day.allowedLitresPerPalm, 0);
    expect(plan.weeklyLitresPerPalm).toBeCloseTo(summed, 10);
    expect(plan.weeklyLitresPerPalm).toBeCloseTo(0.31 * 28 * 64 * 1.5, 6);
  });

  it('asks for longer runs in a hotter week', () => {
    const hot = TRIAL_WEEK_WEATHER.map((day) => ({ ...day, et0Mm: day.et0Mm + 2 }));
    expect(buildWeeklyPlan(BLOCK_A, hot).minutes).toBeGreaterThan(
      buildWeeklyPlan(BLOCK_A, TRIAL_WEEK_WEATHER).minutes,
    );
  });

  it('splits the day across runs when the block runs twice daily', () => {
    const twice = { ...BLOCK_A, runsPerDay: 2 };
    const plan = buildWeeklyPlan(twice, TRIAL_WEEK_WEATHER);
    expect(plan.runs).toBe(14);
    expect(plan.minutes).toBe(20);
  });

  it('refuses to plan without weather', () => {
    expect(() => buildWeeklyPlan(BLOCK_A, [])).toThrow(RangeError);
  });
});
