import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { appStore, initialState } from '../state/appState';
import type { HostLink } from './link';
import { localHostLink, localPhoneLink } from './localLink';
import { joinRoom, type PhoneEvents, type PhoneSession, type PhoneStatus } from './phone';
import type { Role, StageSnapshot } from './protocol';
import { closeRoom, NO_PHONES_NOTICE, openRoom } from './room';

/** A network link that never comes up, as on a laptop with no connection. */
const offline = (): HostLink => ({
  open: () => Promise.reject(new Error('offline')),
  send: () => {},
  close: () => {},
});

const online = (): HostLink => ({ open: () => Promise.resolve(), send: () => {}, close: () => {} });

const until = async (check: () => boolean) => {
  for (let i = 0; i < 100 && !check(); i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
  expect(check()).toBe(true);
};

const sessions: PhoneSession[] = [];

function phone(code: string, phoneId: string, key?: string) {
  const seen = {
    status: [] as PhoneStatus[],
    role: null as Role | null,
    stage: null as StageSnapshot | null,
    voted: null as number | null,
  };
  const events: PhoneEvents = {
    onStatus: (status) => seen.status.push(status),
    onRole: (role) => (seen.role = role),
    onStage: (stage) => (seen.stage = stage),
    onVoted: (minutes) => (seen.voted = minutes),
  };
  const session = joinRoom(code, events, {
    phoneId,
    key,
    links: [(c) => localPhoneLink(c, 200)],
    retryDelayMs: 20,
    maxRetries: 1,
  });
  sessions.push(session);
  return { session, seen };
}

beforeEach(() => {
  appStore.set(initialState());
});

afterEach(() => {
  for (const session of sessions.splice(0)) session.leave();
  closeRoom();
});

describe('opening the room', () => {
  it('opens with a code and a presenter key', async () => {
    await openRoom({ local: localHostLink, remote: online });
    const { room } = appStore.get();

    expect(room.status).toBe('open');
    expect(room.code).toHaveLength(6);
    expect(room.controlKey).toHaveLength(20);
    expect(room.reach).toBe('internet');
    expect(room.notice).toBeNull();
  });

  it('still opens with the network down, and says phones cannot join', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const { room } = appStore.get();

    expect(room.status).toBe('open');
    expect(room.reach).toBe('this-browser');
    expect(room.notice).toBe(NO_PHONES_NOTICE);
  });

  it('does not open a second room over the first', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const { code } = appStore.get().room;
    await openRoom({ local: localHostLink, remote: offline });

    expect(appStore.get().room.code).toBe(code);
  });

  it('closes back to nothing', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    closeRoom();
    expect(appStore.get().room).toMatchObject({ status: 'off', code: null, controlKey: null });
  });
});

describe('a phone in the room', () => {
  it('joins, sees the stage and sends a guess', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const code = appStore.get().room.code!;
    const { session, seen } = phone(code, 'phone-1');

    await until(() => seen.stage !== null);
    expect(seen.role).toBe('voter');
    expect(seen.status.at(-1)).toBe('connected');
    expect(seen.stage).toMatchObject({ usualMinutes: 50, planMinutes: null });
    expect(appStore.get().room.phones).toBe(1);

    session.send({ t: 'vote', minutes: 35 });
    await until(() => seen.voted === 35);
    expect(appStore.get().room.votes).toEqual({ 'phone-1': 35 });
  });

  it('drives the stage when it holds the presenter key', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const { code, controlKey } = appStore.get().room;
    const { session, seen } = phone(code!, 'presenter', controlKey!);

    await until(() => seen.role === 'presenter');
    session.send({ t: 'dial', minutes: 38, held: false });
    await until(() => appStore.get().dialMinutes === 38);

    session.send({ t: 'reveal' });
    await until(() => seen.stage?.planMinutes === 40);
    expect(appStore.get().planRevealed).toBe(true);
  });

  it('cannot drive the stage without the key', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const { session, seen } = phone(appStore.get().room.code!, 'phone-1');

    await until(() => seen.role === 'voter');
    session.send({ t: 'reveal' });
    session.send({ t: 'vote', minutes: 20 });
    await until(() => seen.voted === 20);

    expect(appStore.get().planRevealed).toBe(false);
  });

  it('is told when the presenter closes the room', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const { seen } = phone(appStore.get().room.code!, 'phone-1');
    await until(() => seen.role !== null);

    closeRoom();
    await until(() => seen.status.at(-1) === 'closed');
  });

  it('fails cleanly when no room has that code', async () => {
    const { seen } = phone('ZZZZZ9', 'phone-1');
    await until(() => seen.status.at(-1) === 'failed');
    expect(seen.role).toBeNull();
  });

  it('stops listening once it leaves', async () => {
    await openRoom({ local: localHostLink, remote: offline });
    const { session, seen } = phone(appStore.get().room.code!, 'phone-1');
    await until(() => seen.stage !== null);

    session.leave();
    await until(() => appStore.get().room.phones === 0);

    seen.stage = null;
    appStore.set({ dialMinutes: 12 });
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(seen.stage).toBeNull();
  });
});
