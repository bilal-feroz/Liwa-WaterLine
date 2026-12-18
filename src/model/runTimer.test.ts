import { describe, expect, it } from 'vitest';
import { clock, minutesRan, progress, readTimer, remainingMs, runStatus } from './runTimer';

const timer = { startedAt: 1_000_000, minutes: 40 };
const at = (minutes: number, seconds = 0) => timer.startedAt + minutes * 60_000 + seconds * 1000;

describe('run timer', () => {
  it('counts down from the start time', () => {
    expect(remainingMs(timer, at(0))).toBe(40 * 60_000);
    expect(remainingMs(timer, at(39, 30))).toBe(30_000);
    expect(remainingMs(timer, at(45))).toBe(0);
  });

  it('shows minutes and seconds, rounded up', () => {
    expect(clock(40 * 60_000)).toBe('40:00');
    expect(clock(65_400)).toBe('1:06');
    expect(clock(0)).toBe('0:00');
  });

  it('reports progress between 0 and 1', () => {
    expect(progress(timer, at(0))).toBe(0);
    expect(progress(timer, at(20))).toBe(0.5);
    expect(progress(timer, at(50))).toBe(1);
  });

  it('counts the minutes the water actually ran, including a late close', () => {
    expect(minutesRan(timer, at(40, 10))).toBe(40);
    expect(minutesRan(timer, at(46, 40))).toBe(47);
    expect(minutesRan(timer, at(12))).toBe(12);
  });

  it('logs a run as planned, changed or missed', () => {
    expect(runStatus(40, 40)).toBe('as-planned');
    expect(runStatus(40, 47)).toBe('changed');
    expect(runStatus(40, 0)).toBe('missed');
  });

  it('reads back only a sound saved timer', () => {
    expect(readTimer(JSON.parse(JSON.stringify(timer)))).toEqual(timer);
    expect(readTimer({ startedAt: 'soon', minutes: 40 })).toBeNull();
    expect(readTimer({ startedAt: 1, minutes: 0 })).toBeNull();
    expect(readTimer(null)).toBeNull();
  });
});
