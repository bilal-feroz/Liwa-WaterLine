import { encode } from 'uqr';
import { describe, expect, it } from 'vitest';
import { qrPath } from './qrPath';

const T = true;
const F = false;

describe('qrPath', () => {
  it('draws one rectangle per run of dark modules', () => {
    expect(qrPath([[T, T, F, T]])).toBe('M0 0h2v1h-2zM3 0h1v1h-1z');
  });

  it('moves down a unit for each row', () => {
    expect(
      qrPath([
        [F, T],
        [T, F],
      ]),
    ).toBe('M1 0h1v1h-1zM0 1h1v1h-1z');
  });

  it('draws nothing for an empty grid', () => {
    expect(qrPath([[F, F], [F, F]])).toBe('');
  });

  it('covers every dark module of a real code exactly once', () => {
    const { data, size } = encode('https://example.test/?room=K7QM2P#/join', { ecc: 'M' });
    const dark = data.flat().filter(Boolean).length;

    // Each rectangle is "h<n>": the widths add up to the dark modules.
    const drawn = [...qrPath(data).matchAll(/h(\d+)v1/g)].reduce((sum, m) => sum + Number(m[1]), 0);
    expect(drawn).toBe(dark);
    expect(data).toHaveLength(size);
  });
});
