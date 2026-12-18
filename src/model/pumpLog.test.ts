import { describe, expect, it } from 'vitest';
import {
  comparePeriods,
  dryPalmsReported,
  runVolume,
  sortRunsNewestFirst,
  summarisePeriod,
  type Period,
  type PumpRun,
} from './pumpLog';

const block = { id: 'block-a', palms: 20, flowLpm: 60 };

const baseline: Period = { id: 'baseline', label: 'Usual routine', start: '2026-12-09', end: '2026-12-13' };
const trial: Period = { id: 'trial', label: 'Reviewed plan', start: '2026-12-14', end: '2026-12-18' };

function run(date: string, actualMinutes: number, overrides: Partial<PumpRun> = {}): PumpRun {
  return {
    id: `${date}-${actualMinutes}`,
    blockId: 'block-a',
    date,
    plannedMinutes: null,
    actualMinutes,
    status: actualMinutes === 0 ? 'missed' : 'as-planned',
    meterLitres: null,
    note: '',
    loggedAt: `${date}T06:00:00.000Z`,
    synthetic: true,
    ...overrides,
  };
}

const days = (start: number, count: number) =>
  Array.from({ length: count }, (_, i) => `2026-12-${String(start + i).padStart(2, '0')}`);

describe('runVolume', () => {
  it('estimates from runtime × flow when there is no meter reading', () => {
    expect(runVolume(run('2026-12-09', 50), 60)).toEqual({ litres: 3000, source: 'runtime-x-flow' });
  });

  it('prefers the meter reading when one was taken', () => {
    const metered = run('2026-12-09', 50, { meterLitres: 2870 });
    expect(runVolume(metered, 60)).toEqual({ litres: 2870, source: 'meter' });
  });
});

describe('summarisePeriod', () => {
  it('reports litres per palm per day for a complete period', () => {
    const runs = days(9, 5).map((date) => run(date, 50));
    const summary = summarisePeriod(runs, baseline, block);
    expect(summary.calendarDays).toBe(5);
    expect(summary.runs).toBe(5);
    expect(summary.totalLitres).toBe(15000);
    expect(summary.litresPerPalmPerDay).toBe(150);
    expect(summary.complete).toBe(true);
    expect(summary.estimated).toBe(true);
  });

  it('counts a logged no-run day as zero litres, not as missing', () => {
    const runs = [...days(9, 4).map((date) => run(date, 50)), run('2026-12-13', 0)];
    const summary = summarisePeriod(runs, baseline, block);
    expect(summary.noRunDays).toEqual(['2026-12-13']);
    expect(summary.missingDays).toEqual([]);
    expect(summary.complete).toBe(true);
    expect(summary.runs).toBe(4);
    expect(summary.litresPerPalmPerDay).toBe(120);
  });

  it('marks a period with unlogged days as incomplete', () => {
    const runs = days(9, 3).map((date) => run(date, 50));
    const summary = summarisePeriod(runs, baseline, block);
    expect(summary.missingDays).toEqual(['2026-12-12', '2026-12-13']);
    expect(summary.complete).toBe(false);
  });

  it('ignores other blocks and runs outside the period', () => {
    const runs = [
      ...days(9, 5).map((date) => run(date, 50)),
      run('2026-12-14', 40),
      run('2026-12-10', 90, { blockId: 'block-b', id: 'other' }),
    ];
    expect(summarisePeriod(runs, baseline, block).totalLitres).toBe(15000);
  });

  it('adds up two runs on the same day', () => {
    const runs = [
      ...days(9, 5).map((date) => run(date, 25)),
      ...days(9, 5).map((date) => run(date, 25, { id: `${date}-pm` })),
    ];
    const summary = summarisePeriod(runs, baseline, block);
    expect(summary.runs).toBe(10);
    expect(summary.litresPerPalmPerDay).toBe(150);
  });

  it('is not marked estimated when every run has a meter reading', () => {
    const runs = days(9, 5).map((date) => run(date, 50, { meterLitres: 2900 }));
    const summary = summarisePeriod(runs, baseline, block);
    expect(summary.estimated).toBe(false);
    expect(summary.totalLitres).toBe(14500);
  });
});

describe('comparePeriods', () => {
  it('shows the signed difference between baseline and trial', () => {
    const before = summarisePeriod(days(9, 5).map((d) => run(d, 50)), baseline, block);
    const after = summarisePeriod(days(14, 5).map((d) => run(d, 40)), trial, block);
    const comparison = comparePeriods(before, after);
    expect(comparison.differenceLitresPerPalmPerDay).toBe(-30);
    expect(comparison.percentChange).toBeCloseTo(-20, 10);
    expect(comparison.comparable).toBe(true);
  });

  it('refuses to call incomplete periods comparable', () => {
    const before = summarisePeriod(days(9, 5).map((d) => run(d, 50)), baseline, block);
    const after = summarisePeriod(days(14, 2).map((d) => run(d, 40)), trial, block);
    expect(comparePeriods(before, after).comparable).toBe(false);
  });

  it('has no percentage when the baseline is empty', () => {
    const before = summarisePeriod([], baseline, block);
    const after = summarisePeriod(days(14, 5).map((d) => run(d, 40)), trial, block);
    expect(comparePeriods(before, after).percentChange).toBeNull();
  });
});

describe('sortRunsNewestFirst', () => {
  it('orders by run date, then by logging time', () => {
    const early = run('2026-12-14', 40, { id: 'a', loggedAt: '2026-12-14T05:00:00.000Z' });
    const late = run('2026-12-14', 10, { id: 'b', loggedAt: '2026-12-14T15:00:00.000Z' });
    const older = run('2026-12-13', 50, { id: 'c' });
    expect(sortRunsNewestFirst([older, early, late]).map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('dryPalmsReported', () => {
  it('is false when nobody was asked', () => {
    expect(dryPalmsReported([run('2026-12-14', 40)], 'block-a')).toBe(false);
  });

  it('follows the newest answer', () => {
    const dry = run('2026-12-14', 40, { reachedAll: false });
    const wet = run('2026-12-15', 40, { reachedAll: true });
    expect(dryPalmsReported([dry], 'block-a')).toBe(true);
    expect(dryPalmsReported([dry, wet], 'block-a')).toBe(false);
    expect(dryPalmsReported([wet, { ...dry, date: '2026-12-16' }], 'block-a')).toBe(true);
  });

  it('skips later runs where nobody asked, and other blocks', () => {
    const dry = run('2026-12-14', 40, { reachedAll: false });
    const later = run('2026-12-15', 40);
    const elsewhere = run('2026-12-16', 40, { blockId: 'block-b', reachedAll: true });
    expect(dryPalmsReported([dry, later, elsewhere], 'block-a')).toBe(true);
  });
});
