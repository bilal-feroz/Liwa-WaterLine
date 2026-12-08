import { describe, expect, it } from 'vitest';
import { addDays, calendarDays, eachDay, parseIsoDate, todayIso } from './dates';

describe('dates', () => {
  it('lists every day of the baseline period, ends included', () => {
    expect(eachDay('2026-12-09', '2026-12-13')).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
  });

  it('counts calendar days inclusively', () => {
    expect(calendarDays('2026-12-14', '2026-12-18')).toBe(5);
    expect(calendarDays('2026-12-19', '2026-12-19')).toBe(1);
  });

  it('crosses a month and year boundary', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('rejects malformed and impossible dates', () => {
    expect(() => parseIsoDate('14/12/2026')).toThrow(RangeError);
    expect(() => parseIsoDate('2026-13-40')).toThrow(RangeError);
  });

  it('rejects a period that ends before it starts', () => {
    expect(() => eachDay('2026-12-18', '2026-12-14')).toThrow(RangeError);
  });

  it('formats the local calendar date', () => {
    expect(todayIso(new Date(2026, 11, 8, 23, 30))).toBe('2026-12-08');
  });
});
