import { describe, expect, it } from 'vitest';
import {
  formatRoomCode,
  isRoomCode,
  newControlKey,
  newRoomCode,
  normaliseRoomCode,
  ROOM_ALPHABET,
} from './roomCode';

const fixed = (...values: number[]) => (length: number) => values.slice(0, length);

describe('newRoomCode', () => {
  it('makes a six-character code from the unambiguous alphabet', () => {
    const code = newRoomCode();
    expect(code).toHaveLength(6);
    expect(isRoomCode(code)).toBe(true);
  });

  it('maps random bytes onto the alphabet', () => {
    expect(newRoomCode(fixed(0, 1, 2, 31, 32, 255))).toBe('ABC9A9');
  });

  it('does not repeat itself', () => {
    const codes = new Set(Array.from({ length: 200 }, () => newRoomCode()));
    expect(codes.size).toBe(200);
  });
});

describe('ROOM_ALPHABET', () => {
  it('leaves out the characters people confuse', () => {
    for (const char of '0O1I') expect(ROOM_ALPHABET).not.toContain(char);
    expect(ROOM_ALPHABET).toHaveLength(32);
  });
});

describe('normaliseRoomCode', () => {
  it('accepts lower case, spaces and dashes', () => {
    expect(normaliseRoomCode(' k7q-m2p ')).toBe('K7QM2P');
    expect(normaliseRoomCode('k7q m2p')).toBe('K7QM2P');
  });
});

describe('isRoomCode', () => {
  it('rejects the wrong length, wrong characters and non-text', () => {
    expect(isRoomCode('K7QM2')).toBe(false);
    expect(isRoomCode('K7QM2PX')).toBe(false);
    expect(isRoomCode('K7QM20')).toBe(false);
    expect(isRoomCode('k7qm2p')).toBe(false);
    expect(isRoomCode(123456)).toBe(false);
    expect(isRoomCode(null)).toBe(false);
  });
});

describe('formatRoomCode', () => {
  it('groups the code in threes', () => {
    expect(formatRoomCode('K7QM2P')).toBe('K7Q M2P');
  });
});

describe('newControlKey', () => {
  it('is much longer than a room code', () => {
    expect(newControlKey()).toHaveLength(20);
    expect(newControlKey()).not.toBe(newControlKey());
  });
});
