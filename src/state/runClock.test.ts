import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  advanceRun,
  beginRun,
  cancelRun,
  haltRun,
  IDLE,
  MINUTES_PER_SECOND,
  PRIME_SECONDS,
  runSnapshot,
  runState,
  startRun,
  stopRun,
  subscribeRun,
  tickRun,
} from './runClock';

describe('a pump run', () => {
  it('starts by filling the pipes', () => {
    expect(beginRun(50)).toEqual({ phase: 'priming', target: 50, minute: 0, prime: 0 });
  });

  it('does not start for a runtime of zero', () => {
    expect(beginRun(0)).toBe(IDLE);
    expect(beginRun(-5)).toBe(IDLE);
    expect(beginRun(Number.NaN)).toBe(IDLE);
  });

  it('counts no water until the pipes are full', () => {
    const halfway = advanceRun(beginRun(50), PRIME_SECONDS / 2);
    expect(halfway.phase).toBe('priming');
    expect(halfway.prime).toBeCloseTo(0.5);
    expect(halfway.minute).toBe(0);
  });

  it('carries the time left over from priming into the count', () => {
    const run = advanceRun(beginRun(50), PRIME_SECONDS + 1);
    expect(run.phase).toBe('running');
    expect(run.prime).toBe(1);
    expect(run.minute).toBeCloseTo(MINUTES_PER_SECOND);
  });

  it('stops exactly on its runtime', () => {
    const run = advanceRun(beginRun(40), PRIME_SECONDS + 1000);
    expect(run).toMatchObject({ phase: 'done', minute: 40, target: 40 });
  });

  it('stays finished', () => {
    const done = advanceRun(beginRun(40), PRIME_SECONDS + 1000);
    expect(advanceRun(done, 5)).toBe(done);
  });

  it('ignores a step of no time', () => {
    const run = beginRun(50);
    expect(advanceRun(run, 0)).toBe(run);
    expect(advanceRun(run, -1)).toBe(run);
  });

  it('plays a 50 minute run in under a quarter of a minute', () => {
    expect(PRIME_SECONDS + 50 / MINUTES_PER_SECOND).toBeLessThan(15);
  });
});

describe('stopping the pump by hand', () => {
  const running = (minute: number) => ({ phase: 'running' as const, target: 50, minute, prime: 1 });

  it('ends the run on the last whole minute', () => {
    expect(haltRun(running(37.8))).toEqual({ phase: 'done', target: 37, minute: 37, prime: 1 });
  });

  it('forgets a run stopped before any water arrived', () => {
    expect(haltRun(beginRun(50))).toBe(IDLE);
    expect(haltRun(running(0.6))).toBe(IDLE);
  });

  it('leaves a finished run alone', () => {
    const done = { phase: 'done' as const, target: 40, minute: 40, prime: 1 };
    expect(haltRun(done)).toBe(done);
  });
});

describe('the shared run clock', () => {
  afterEach(() => cancelRun());

  it('tells the page about whole minutes, not every frame', () => {
    const heard = vi.fn();
    const stop = subscribeRun(heard);

    startRun(50);
    expect(heard).toHaveBeenCalledTimes(1);

    tickRun(PRIME_SECONDS);
    expect(runSnapshot()).toEqual({ phase: 'running', target: 50, minute: 0 });
    expect(heard).toHaveBeenCalledTimes(2);

    // A tenth of a minute: the scene sees it, the page does not.
    tickRun(0.1 / MINUTES_PER_SECOND);
    expect(runState().minute).toBeCloseTo(0.1);
    expect(heard).toHaveBeenCalledTimes(2);

    tickRun(1 / MINUTES_PER_SECOND);
    expect(runSnapshot().minute).toBe(1);
    expect(heard).toHaveBeenCalledTimes(3);
    stop();
  });

  it('hands back the same snapshot until something changes', () => {
    startRun(50);
    const first = runSnapshot();
    tickRun(0.01);
    expect(runSnapshot()).toBe(first);
  });

  it('reports the minute it was stopped on', () => {
    startRun(50);
    tickRun(PRIME_SECONDS + 23.4 / MINUTES_PER_SECOND);
    expect(stopRun()).toBe(23);
    expect(runSnapshot()).toEqual({ phase: 'done', target: 23, minute: 23 });
  });

  it('can be cancelled back to idle', () => {
    startRun(50);
    tickRun(PRIME_SECONDS + 2);
    cancelRun();
    expect(runState()).toBe(IDLE);
    expect(runSnapshot().phase).toBe('idle');
  });

  it('stops telling a listener that has left', () => {
    const heard = vi.fn();
    subscribeRun(heard)();
    startRun(50);
    expect(heard).not.toHaveBeenCalled();
  });
});
