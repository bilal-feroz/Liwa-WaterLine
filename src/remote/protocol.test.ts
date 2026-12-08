import { describe, expect, it } from 'vitest';
import {
  PROTOCOL_VERSION,
  readClientMessage,
  readHostMessage,
  type StageSnapshot,
} from './protocol';

const stage: StageSnapshot = {
  blockName: 'Block A',
  usualMinutes: 50,
  dialMax: 60,
  flowLpm: 60,
  dialMinutes: 50,
  shot: 'dunes',
  planRevealed: false,
  planMinutes: null,
  hold: false,
  votingOpen: true,
  voteCount: 0,
  pumping: false,
};

describe('readClientMessage', () => {
  it('reads a hello with and without a presenter key', () => {
    expect(readClientMessage({ t: 'hello', v: PROTOCOL_VERSION, id: 'phone-1' })).toEqual({
      t: 'hello',
      v: PROTOCOL_VERSION,
      id: 'phone-1',
    });
    expect(readClientMessage({ t: 'hello', v: PROTOCOL_VERSION, id: 'phone-1', key: 'SECRET' })).toEqual({
      t: 'hello',
      v: PROTOCOL_VERSION,
      id: 'phone-1',
      key: 'SECRET',
    });
  });

  it('rejects a hello from another version or with no id', () => {
    expect(readClientMessage({ t: 'hello', v: PROTOCOL_VERSION + 1, id: 'phone-1' })).toBeNull();
    expect(readClientMessage({ t: 'hello', v: PROTOCOL_VERSION, id: '' })).toBeNull();
    expect(readClientMessage({ t: 'hello', v: PROTOCOL_VERSION, id: 'x'.repeat(65) })).toBeNull();
  });

  it('reads a vote', () => {
    expect(readClientMessage({ t: 'vote', minutes: 35 })).toEqual({ t: 'vote', minutes: 35 });
  });

  it.each([
    ['text minutes', { t: 'vote', minutes: '35' }],
    ['negative minutes', { t: 'vote', minutes: -1 }],
    ['more than a day', { t: 'vote', minutes: 5000 }],
    ['not a number', { t: 'vote', minutes: Number.NaN }],
    ['a dial without the held flag', { t: 'dial', minutes: 30 }],
    ['an unknown camera shot', { t: 'shot', shot: 'orbit' }],
    ['a voting switch that is not on or off', { t: 'voting', open: 'yes' }],
    ['an unknown message', { t: 'delete-everything' }],
  ])('rejects %s', (_, message) => {
    expect(readClientMessage(message)).toBeNull();
  });

  it('rejects things that are not messages', () => {
    expect(readClientMessage(null)).toBeNull();
    expect(readClientMessage('reveal')).toBeNull();
    expect(readClientMessage([{ t: 'reveal' }])).toBeNull();
  });

  it('carries only the fields it knows', () => {
    const message = readClientMessage({ t: 'dial', minutes: 40, held: true, planRevealed: true });
    expect(message).toEqual({ t: 'dial', minutes: 40, held: true });
  });

  it('reads the presenter controls', () => {
    expect(readClientMessage({ t: 'shot', shot: 'tank' })).toEqual({ t: 'shot', shot: 'tank' });
    expect(readClientMessage({ t: 'reveal' })).toEqual({ t: 'reveal' });
    expect(readClientMessage({ t: 'again' })).toEqual({ t: 'again' });
    expect(readClientMessage({ t: 'voting', open: false })).toEqual({ t: 'voting', open: false });
  });

  it('reads the pump being started and stopped', () => {
    expect(readClientMessage({ t: 'pump', on: true })).toEqual({ t: 'pump', on: true });
    expect(readClientMessage({ t: 'pump', on: false })).toEqual({ t: 'pump', on: false });
    expect(readClientMessage({ t: 'pump' })).toBeNull();
    expect(readClientMessage({ t: 'pump', on: 'yes' })).toBeNull();
  });
});

describe('readHostMessage', () => {
  it('reads a welcome for each role', () => {
    expect(readHostMessage({ t: 'welcome', v: PROTOCOL_VERSION, role: 'voter' })).toEqual({
      t: 'welcome',
      v: PROTOCOL_VERSION,
      role: 'voter',
    });
    expect(readHostMessage({ t: 'welcome', v: PROTOCOL_VERSION, role: 'admin' })).toBeNull();
  });

  it('reads a stage snapshot back unchanged', () => {
    expect(readHostMessage({ t: 'state', stage })).toEqual({ t: 'state', stage });
  });

  it('reads a snapshot after the reveal', () => {
    const revealed = { ...stage, planRevealed: true, planMinutes: 40 };
    expect(readHostMessage({ t: 'state', stage: revealed })).toEqual({ t: 'state', stage: revealed });
  });

  it('reads a stage with its pump running', () => {
    const running = { ...stage, pumping: true };
    expect(readHostMessage({ t: 'state', stage: running })).toEqual({ t: 'state', stage: running });
  });

  it('takes a stage that says nothing about its pump as not running it', () => {
    const { pumping: _dropped, ...older } = stage;
    expect(readHostMessage({ t: 'state', stage: older })).toEqual({ t: 'state', stage });
    expect(readHostMessage({ t: 'state', stage: { ...stage, pumping: 'yes' } })).toBeNull();
  });

  it('rejects a snapshot with a field missing or out of range', () => {
    const { voteCount: _dropped, ...missing } = stage;
    expect(readHostMessage({ t: 'state', stage: missing })).toBeNull();
    expect(readHostMessage({ t: 'state', stage: { ...stage, dialMax: 0 } })).toBeNull();
    expect(readHostMessage({ t: 'state', stage: { ...stage, shot: 'orbit' } })).toBeNull();
    expect(readHostMessage({ t: 'state', stage: { ...stage, voteCount: 1.5 } })).toBeNull();
  });

  it('reads the vote confirmation and the closing notice', () => {
    expect(readHostMessage({ t: 'voted', minutes: 35 })).toEqual({ t: 'voted', minutes: 35 });
    expect(readHostMessage({ t: 'voted', minutes: null })).toEqual({ t: 'voted', minutes: null });
    expect(readHostMessage({ t: 'voted', minutes: '35' })).toBeNull();
    expect(readHostMessage({ t: 'closed' })).toEqual({ t: 'closed' });
  });
});
