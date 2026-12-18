import { describe, expect, it } from 'vitest';
import { exampleLog } from '../data/exampleLog';
import { loggedDays } from './dailyLog';
import type { Period, PumpRun } from './pumpLog';

const block = { id: 'block-a', flowLpm: 60 };
const periods: { baseline: Period; trial: Period } = {
  baseline: { id: 'baseline', label: 'Usual routine', start: '2026-12-09', end: '2026-12-10' },
  trial: { id: 'trial', label: 'Reviewed plan', start: '2026-12-14', end: '2026-12-15' },
};

const run = (date: string, actualMinutes: number, overrides: Partial<PumpRun> = {}): PumpRun => ({
  id: `${date}-${actualMinutes}`,
  blockId: 'block-a',
  date,
  plannedMinutes: null,
  actualMinutes,
  status: 'logged',
  meterLitres: null,
  note: '',
  loggedAt: `${date}T06:00:00.000Z`,
  synthetic: false,
  ...overrides,
});

describe('loggedDays', () => {
  it('lists every day of both periods in order, and keeps a day with no entry as a gap', () => {
    const days = loggedDays([run('2026-12-09', 50)], periods, block);
    expect(days.map((day) => [day.date, day.period, day.litres])).toEqual([
      ['2026-12-09', 'baseline', 3000],
      ['2026-12-10', 'baseline', null],
      ['2026-12-14', 'trial', null],
      ['2026-12-15', 'trial', null],
    ]);
  });

  it('adds up a day, prefers the meter, and marks estimates', () => {
    const days = loggedDays(
      [run('2026-12-14', 40, { meterLitres: 2350 }), run('2026-12-14', 10)],
      periods,
      block,
    );
    expect(days[2]).toMatchObject({ litres: 2950, minutes: 50, estimated: true });
  });

  it('shows a logged no-run day as zero, not as a gap', () => {
    expect(loggedDays([run('2026-12-10', 0, { status: 'missed' })], periods, block)[1]?.litres).toBe(0);
  });

  it('carries the operator saying some palms stayed dry', () => {
    const days = loggedDays([run('2026-12-15', 40, { reachedAll: false })], periods, block);
    expect(days[3]?.dryReported).toBe(true);
  });

  it('covers all ten days of the example log', () => {
    const full = {
      baseline: { ...periods.baseline, end: '2026-12-13' },
      trial: { ...periods.trial, end: '2026-12-18' },
    };
    const days = loggedDays(exampleLog('block-a'), full, block);
    expect(days).toHaveLength(10);
    expect(days.every((day) => day.litres !== null)).toBe(true);
  });
});
