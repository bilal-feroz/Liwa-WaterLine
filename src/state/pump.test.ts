import { beforeEach, describe, expect, it } from 'vitest';
import { resetStage, revealPlan, setDial, setShot, startDrag } from './actions';
import { appStore, initialState } from './appState';
import { BLOCK_SHARE, runPump, shotForRun, stopPump, togglePump } from './pump';
import {
  cancelRun,
  MINUTES_PER_SECOND,
  PRIME_SECONDS,
  runSnapshot,
  tickRun,
  type RunSnapshot,
} from './runClock';

const at = (phase: RunSnapshot['phase'], minute: number, target = 50): RunSnapshot => ({ phase, minute, target });
/** Real seconds that bring a fresh run to this minute. */
const secondsTo = (minute: number) => PRIME_SECONDS + minute / MINUTES_PER_SECOND;

beforeEach(() => {
  cancelRun();
  appStore.set(initialState());
});

describe('where the camera goes during a run', () => {
  it('looks over the block once water is being counted', () => {
    expect(shotForRun(at('running', 0), at('priming', 0))).toBe('block');
  });

  it('turns to the tank part of the way through', () => {
    const turn = 50 * BLOCK_SHARE;
    expect(shotForRun(at('running', turn), at('running', turn - 1))).toBe('tank');
  });

  it('does not keep asking for the tank after the turn', () => {
    expect(shotForRun(at('running', 30), at('running', 29))).toBeNull();
    expect(shotForRun(at('running', 5), at('running', 4))).toBeNull();
  });

  it('goes straight to the tank when one step lands past the turn', () => {
    expect(shotForRun(at('running', 30), at('priming', 0))).toBe('tank');
  });

  it('ends on the tank', () => {
    expect(shotForRun(at('done', 50), at('running', 49))).toBe('tank');
    expect(shotForRun(at('done', 50), at('done', 50))).toBeNull();
  });

  it('leaves the camera alone while the pipes fill', () => {
    expect(shotForRun(at('priming', 0), at('idle', 0, 0))).toBeNull();
  });
});

describe('running the pump', () => {
  it('plays what is on the dial', () => {
    setDial(42);
    runPump();
    expect(runSnapshot()).toEqual({ phase: 'priming', target: 42, minute: 0 });
  });

  it('does nothing with the dial at zero', () => {
    setDial(0);
    runPump();
    expect(runSnapshot().phase).toBe('idle');
  });

  it('takes the camera over the block, then to the tank', () => {
    runPump();
    expect(appStore.get().shot).toBe('block');
    tickRun(secondsTo(50 * BLOCK_SHARE + 1));
    expect(appStore.get().shot).toBe('tank');
  });

  it('stays at the pump while it starts, when started from there', () => {
    setShot('pump');
    runPump();
    expect(appStore.get().shot).toBe('pump');
    tickRun(secondsTo(1));
    expect(appStore.get().shot).toBe('block');
  });

  it('stops steering once a shot is picked by hand', () => {
    runPump();
    setShot('grove');
    tickRun(secondsTo(50));
    expect(runSnapshot().phase).toBe('done');
    expect(appStore.get().shot).toBe('grove');
  });

  it('ends on the tank with the dial where it was', () => {
    runPump();
    tickRun(secondsTo(50));
    expect(runSnapshot()).toEqual({ phase: 'done', target: 50, minute: 50 });
    expect(appStore.get()).toMatchObject({ shot: 'tank', dialMinutes: 50 });
  });
});

describe('stopping the pump', () => {
  it('turns the dial back to the minute it stopped on', () => {
    runPump();
    tickRun(secondsTo(37.6));
    stopPump();
    expect(runSnapshot()).toEqual({ phase: 'done', target: 37, minute: 37 });
    expect(appStore.get()).toMatchObject({ dialMinutes: 37, shot: 'tank' });
  });

  it('keeps the dial when it is stopped before any water is counted', () => {
    runPump();
    tickRun(PRIME_SECONDS / 2);
    stopPump();
    expect(runSnapshot().phase).toBe('idle');
    expect(appStore.get().dialMinutes).toBe(50);
  });

  it('is what the same button does while the pump is going', () => {
    togglePump();
    expect(runSnapshot().phase).toBe('priming');
    tickRun(secondsTo(20.2));
    togglePump();
    expect(runSnapshot()).toMatchObject({ phase: 'done', minute: 20 });
    togglePump();
    expect(runSnapshot()).toMatchObject({ phase: 'priming', target: 20 });
  });
});

describe('what ends a run', () => {
  const midRun = () => {
    runPump();
    tickRun(secondsTo(10));
    expect(runSnapshot().phase).toBe('running');
  };

  it('moving the dial', () => {
    midRun();
    setDial(30);
    expect(runSnapshot().phase).toBe('idle');
  });

  it('taking hold of the dial', () => {
    midRun();
    startDrag();
    expect(runSnapshot().phase).toBe('idle');
  });

  it('revealing the plan', () => {
    midRun();
    revealPlan(40);
    expect(runSnapshot().phase).toBe('idle');
    expect(appStore.get().dialMinutes).toBe(40);
  });

  it('asking the room again', () => {
    midRun();
    resetStage();
    expect(runSnapshot().phase).toBe('idle');
  });

  it('leaves a finished run on show until then', () => {
    runPump();
    tickRun(secondsTo(50));
    setShot('block');
    expect(runSnapshot().phase).toBe('done');
  });
});
