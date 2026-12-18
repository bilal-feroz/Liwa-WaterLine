import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import type { PumpRun } from '../model/pumpLog';
import { deriveRecord } from './record';

const run = (reachedAll: boolean | undefined, date = '2026-12-14'): PumpRun => ({
  id: `${date}-${String(reachedAll)}`,
  blockId: BLOCK_A.id,
  date,
  plannedMinutes: 40,
  actualMinutes: 40,
  status: 'as-planned',
  meterLitres: null,
  note: '',
  loggedAt: `${date}T06:00:00.000Z`,
  synthetic: false,
  ...(reachedAll === undefined ? {} : { reachedAll }),
});

describe('deriveRecord', () => {
  it('issues the 40-minute plan for Block A with no field reports', () => {
    expect(deriveRecord(BLOCK_A, TRIAL_WEEK_WEATHER, 'measured').review.minutes).toBe(40);
  });

  it('keeps the usual run after the operator reports dry palms', () => {
    const { review } = deriveRecord(BLOCK_A, TRIAL_WEEK_WEATHER, 'measured', [run(false)]);
    expect(review.decision).toBe('hold');
    expect(review.minutes).toBe(50);
    expect(review.blocking).toEqual(['coverage']);
  });

  it('issues the plan again once a later run reached every palm', () => {
    const runs = [run(false), run(true, '2026-12-15')];
    expect(deriveRecord(BLOCK_A, TRIAL_WEEK_WEATHER, 'measured', runs).review.minutes).toBe(40);
  });
});
