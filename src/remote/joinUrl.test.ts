import { describe, expect, it } from 'vitest';
import { joinUrl, reachableByPhones, readJoinParams } from './joinUrl';

const page = { origin: 'https://example.test', pathname: '/' };

describe('joinUrl', () => {
  it('puts the room code ahead of the route', () => {
    expect(joinUrl(page, 'K7QM2P')).toBe('https://example.test/?room=K7QM2P#/join');
  });

  it('adds the presenter key only when pairing', () => {
    expect(joinUrl(page, 'K7QM2P', 'SECRETKEY')).toBe(
      'https://example.test/?room=K7QM2P&key=SECRETKEY#/join',
    );
    expect(joinUrl(page, 'K7QM2P', null)).not.toContain('key=');
  });

  it('keeps the folder the app is served from', () => {
    const nested = { origin: 'https://example.test', pathname: '/exhibit/' };
    expect(joinUrl(nested, 'K7QM2P')).toBe('https://example.test/exhibit/?room=K7QM2P#/join');
  });

  it('reads back what it wrote', () => {
    const url = new URL(joinUrl(page, 'K7QM2P', 'SECRETKEY'));
    expect(readJoinParams(url.search)).toEqual({ code: 'K7QM2P', key: 'SECRETKEY' });
  });
});

describe('readJoinParams', () => {
  it('tidies a typed code', () => {
    expect(readJoinParams('?room=k7q-m2p').code).toBe('K7QM2P');
  });

  it('has no code when the address carries none or a bad one', () => {
    expect(readJoinParams('')).toEqual({ code: null, key: null });
    expect(readJoinParams('?room=nope').code).toBeNull();
    expect(readJoinParams('?room=K7QM20').code).toBeNull();
  });

  it('ignores an absurdly long key', () => {
    expect(readJoinParams(`?room=K7QM2P&key=${'x'.repeat(65)}`).key).toBeNull();
  });
});

describe('reachableByPhones', () => {
  it('is false for a page served from this machine only', () => {
    expect(reachableByPhones('localhost')).toBe(false);
    expect(reachableByPhones('127.0.0.1')).toBe(false);
    expect(reachableByPhones('[::1]')).toBe(false);
    expect(reachableByPhones('app.localhost')).toBe(false);
  });

  it('is true for a deployed site or a laptop on the venue network', () => {
    expect(reachableByPhones('example.test')).toBe(true);
    expect(reachableByPhones('192.168.1.20')).toBe(true);
  });
});
