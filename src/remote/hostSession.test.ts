import { beforeEach, describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { patchRoom, resetStage, setDial, setScenario } from '../state/actions';
import { appStore, initialState } from '../state/appState';
import { cancelRun, MINUTES_PER_SECOND, PRIME_SECONDS, runSnapshot, tickRun } from '../state/runClock';
import { createHostSession, stageSnapshot } from './hostSession';
import { PROTOCOL_VERSION, type HostMessage } from './protocol';

const KEY = 'PRESENTERKEYPRESENTER';

function room() {
  const sent: { to: string; message: HostMessage }[] = [];
  const session = createHostSession({
    controlKey: KEY,
    send: (to, message) => sent.push({ to, message }),
    defer: (run) => run(),
  });
  const hello = (connection: string, id: string, key?: string) =>
    session.receive(connection, { t: 'hello', v: PROTOCOL_VERSION, id, ...(key ? { key } : {}) });
  const to = (connection: string) => sent.filter((s) => s.to === connection).map((s) => s.message);
  const last = (connection: string) => to(connection).at(-1);
  return { session, sent, hello, to, last };
}

beforeEach(() => {
  cancelRun();
  appStore.set(initialState());
  patchRoom({ status: 'open', code: 'K7QM2P', controlKey: KEY });
});

describe('stageSnapshot', () => {
  it('keeps the plan from the phones until the reveal', () => {
    expect(stageSnapshot(appStore.get()).planMinutes).toBeNull();

    appStore.set({ planRevealed: true });
    const revealed = stageSnapshot(appStore.get());
    expect(revealed.planMinutes).toBe(40);
    expect(revealed.votingOpen).toBe(false);
  });

  it('describes the dial the phones should draw', () => {
    expect(stageSnapshot(appStore.get())).toMatchObject({
      blockName: BLOCK_A.name,
      usualMinutes: 50,
      dialMax: 60,
      dialMinutes: 50,
      flowLpm: 60,
      votingOpen: true,
      voteCount: 0,
    });
  });

  it('marks a held reduction once revealed', () => {
    setScenario('well-reading-missing');
    appStore.set({ planRevealed: true });
    const snapshot = stageSnapshot(appStore.get());
    expect(snapshot.hold).toBe(true);
    expect(snapshot.planMinutes).toBe(50);
  });
});

describe('a phone joining', () => {
  it('is welcomed as a voter and sent the stage', () => {
    const { hello, to } = room();
    hello('c1', 'phone-1');

    expect(to('c1')[0]).toEqual({ t: 'welcome', v: PROTOCOL_VERSION, role: 'voter' });
    expect(to('c1')[1]).toMatchObject({ t: 'state', stage: { usualMinutes: 50 } });
    expect(appStore.get().room.phones).toBe(1);
  });

  it('becomes the presenter only with the right key', () => {
    const { hello, to } = room();
    hello('c1', 'phone-1', KEY);
    hello('c2', 'phone-2', 'WRONGKEY');

    expect(to('c1')[0]).toMatchObject({ role: 'presenter' });
    expect(to('c2')[0]).toMatchObject({ role: 'voter' });
    expect(appStore.get().room).toMatchObject({ presenters: 1, phones: 1 });
  });

  it('counts one phone once, however many tabs it opens', () => {
    const { hello } = room();
    hello('c1', 'phone-1');
    hello('c2', 'phone-1');
    expect(appStore.get().room.phones).toBe(1);
  });

  it('is forgotten when it leaves', () => {
    const { session, hello } = room();
    hello('c1', 'phone-1');
    session.leave('c1');
    expect(appStore.get().room.phones).toBe(0);
  });

  it('gets its earlier guess back after a reload', () => {
    const { session, hello, last } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'vote', minutes: 35 });
    session.leave('c1');

    hello('c2', 'phone-1');
    expect(last('c2')).toEqual({ t: 'voted', minutes: 35 });
  });
});

describe('voting', () => {
  it('records a guess and confirms it to the phone', () => {
    const { session, hello, to } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'vote', minutes: 35 });

    expect(appStore.get().room.votes).toEqual({ 'phone-1': 35 });
    expect(to('c1')).toContainEqual({ t: 'voted', minutes: 35 });
    expect(to('c1')).toContainEqual(expect.objectContaining({ t: 'state', stage: expect.objectContaining({ voteCount: 1 }) }));
  });

  it('confirms the guess the stage holds, clamped to the dial', () => {
    const { session, hello, to } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'vote', minutes: 400 });

    expect(to('c1')).toContainEqual({ t: 'voted', minutes: 60 });
  });

  it('tells the phone when a new round clears its guess', () => {
    const { session, hello, last, to } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'vote', minutes: 35 });

    resetStage();
    expect(appStore.get().room.votes).toEqual({});
    expect(to('c1')).toContainEqual({ t: 'voted', minutes: null });
    expect(last('c1')).toMatchObject({ t: 'state', stage: { voteCount: 0 } });
  });

  it('confirms a guess once, not on every stage update', () => {
    const { session, hello, to } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'vote', minutes: 35 });
    setDial(20);

    expect(to('c1').filter((message) => message.t === 'voted')).toHaveLength(1);
  });

  it('ignores a vote before the phone has said hello', () => {
    const { session, sent } = room();
    session.receive('stranger', { t: 'vote', minutes: 35 });

    expect(appStore.get().room.votes).toEqual({});
    expect(sent).toEqual([]);
  });

  it('takes no votes once voting is closed', () => {
    const { session, hello } = room();
    hello('c1', 'phone-1');
    patchRoom({ votingOpen: false });
    session.receive('c1', { t: 'vote', minutes: 35 });

    expect(appStore.get().room.votes).toEqual({});
  });

  it('takes no votes after the reveal', () => {
    const { session, hello } = room();
    hello('c1', 'phone-1');
    appStore.set({ planRevealed: true });
    session.receive('c1', { t: 'vote', minutes: 35 });

    expect(appStore.get().room.votes).toEqual({});
  });

  it('tells every phone how many guesses are in', () => {
    const { session, hello, last } = room();
    hello('c1', 'phone-1');
    hello('c2', 'phone-2');
    session.receive('c1', { t: 'vote', minutes: 35 });

    expect(last('c2')).toMatchObject({ t: 'state', stage: { voteCount: 1 } });
  });
});

describe('driving the stage', () => {
  it('lets the presenter phone turn the dial', () => {
    const { session, hello } = room();
    hello('c1', 'presenter', KEY);
    session.receive('c1', { t: 'dial', minutes: 38, held: true });

    expect(appStore.get()).toMatchObject({ dialMinutes: 38, dragging: true, shot: 'tank' });

    session.receive('c1', { t: 'dial', minutes: 40, held: false });
    expect(appStore.get()).toMatchObject({ dialMinutes: 40, dragging: false });
  });

  it('does not let a voter touch the dial, the camera or the reveal', () => {
    const { session, hello } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'dial', minutes: 10, held: false });
    session.receive('c1', { t: 'shot', shot: 'tank' });
    session.receive('c1', { t: 'reveal' });
    session.receive('c1', { t: 'voting', open: false });

    expect(appStore.get()).toMatchObject({ dialMinutes: 50, shot: 'dunes', planRevealed: false });
    expect(appStore.get().room.votingOpen).toBe(true);
  });

  it('lets the presenter phone run the pump and stop it', () => {
    const { session, hello, last } = room();
    hello('c1', 'presenter', KEY);
    session.receive('c1', { t: 'pump', on: true });

    expect(runSnapshot()).toMatchObject({ phase: 'priming', target: 50 });
    expect(last('c1')).toMatchObject({ t: 'state', stage: { pumping: true } });

    tickRun(PRIME_SECONDS + 31.5 / MINUTES_PER_SECOND);
    session.receive('c1', { t: 'pump', on: false });

    expect(runSnapshot()).toMatchObject({ phase: 'done', minute: 31 });
    expect(last('c1')).toMatchObject({ t: 'state', stage: { pumping: false, dialMinutes: 31 } });
  });

  it('tells the phones when a run ends on its own', () => {
    const { session, hello, last } = room();
    hello('c1', 'phone-1');
    hello('c2', 'presenter', KEY);
    session.receive('c2', { t: 'pump', on: true });
    expect(last('c1')).toMatchObject({ t: 'state', stage: { pumping: true } });

    tickRun(PRIME_SECONDS + 50 / MINUTES_PER_SECOND);
    expect(last('c1')).toMatchObject({ t: 'state', stage: { pumping: false } });
  });

  it('does not let a voter start the pump', () => {
    const { session, hello } = room();
    hello('c1', 'phone-1');
    session.receive('c1', { t: 'pump', on: true });

    expect(runSnapshot().phase).toBe('idle');
  });

  it('reveals the reviewed plan, not whatever the phone asks for', () => {
    const { session, hello, last } = room();
    hello('c1', 'presenter', KEY);
    session.receive('c1', { t: 'reveal', minutes: 5 });

    expect(appStore.get()).toMatchObject({ planRevealed: true, dialMinutes: 40 });
    expect(last('c1')).toMatchObject({ t: 'state', stage: { planMinutes: 40, planRevealed: true } });
  });

  it('moves the camera and closes voting from the presenter phone', () => {
    const { session, hello } = room();
    hello('c1', 'presenter', KEY);
    session.receive('c1', { t: 'shot', shot: 'grove' });
    session.receive('c1', { t: 'voting', open: false });

    expect(appStore.get().shot).toBe('grove');
    expect(appStore.get().room.votingOpen).toBe(false);
  });

  it('asks the room again: the stage resets and the guesses clear', () => {
    const { session, hello } = room();
    hello('c1', 'presenter', KEY);
    hello('c2', 'phone-2');
    session.receive('c2', { t: 'vote', minutes: 35 });
    session.receive('c1', { t: 'reveal' });
    session.receive('c1', { t: 'again' });

    expect(appStore.get()).toMatchObject({ planRevealed: false, dialMinutes: 50 });
    expect(appStore.get().room.votes).toEqual({});
    expect(appStore.get().room.status).toBe('open');
  });

  it('drops a message it does not understand', () => {
    const { session, hello } = room();
    hello('c1', 'presenter', KEY);
    session.receive('c1', { t: 'dial', minutes: 'lots', held: false });
    session.receive('c1', 'reveal');

    expect(appStore.get()).toMatchObject({ dialMinutes: 50, planRevealed: false });
  });
});

describe('closing the room', () => {
  it('tells every phone and stops sending', () => {
    const { session, hello, last, sent } = room();
    hello('c1', 'phone-1');
    session.close();
    expect(last('c1')).toEqual({ t: 'closed' });

    const before = sent.length;
    appStore.set({ dialMinutes: 20 });
    expect(sent).toHaveLength(before);
  });
});
