import { describe, expect, it } from 'vitest';
import { phoneId } from './phoneId';

function memory(seed: Record<string, string> = {}) {
  const items = new Map(Object.entries(seed));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    items,
  };
}

describe('phoneId', () => {
  it('makes an id and keeps it for the next reload', () => {
    const storage = memory();
    const first = phoneId(storage);
    expect(first.length).toBeGreaterThan(8);
    expect(phoneId(storage)).toBe(first);
  });

  it('gives two tabs different ids', () => {
    expect(phoneId(memory())).not.toBe(phoneId(memory()));
  });

  it('still works where storage is blocked', () => {
    const blocked = {
      getItem: () => {
        throw new DOMException('Denied', 'SecurityError');
      },
      setItem: () => {},
    };
    expect(phoneId(blocked).length).toBeGreaterThan(8);
    expect(phoneId(null).length).toBeGreaterThan(8);
  });

  it('replaces a stored id that is too long to be one of ours', () => {
    const storage = memory({ 'waterline-phone': 'x'.repeat(200) });
    expect(phoneId(storage).length).toBeLessThanOrEqual(64);
  });
});
