import { describe, expect, it, vi } from 'vitest';
import { flatViewRequested, webglAvailable } from './webgl';

type FakeDocument = Parameters<typeof webglAvailable>[0];

const docWith = (getContext: (kind: string) => unknown) =>
  ({ createElement: () => ({ getContext }) }) as unknown as FakeDocument;

describe('webglAvailable', () => {
  it('is true when a WebGL 2 context can be made', () => {
    const loseContext = vi.fn();
    const doc = docWith((kind) =>
      kind === 'webgl2' ? { getExtension: () => ({ loseContext }) } : null,
    );
    expect(webglAvailable(doc)).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it('is false when the browser only has WebGL 1', () => {
    const doc = docWith((kind) => (kind === 'webgl' ? { getExtension: () => null } : null));
    expect(webglAvailable(doc)).toBe(false);
  });

  it('is false when asking for a context throws', () => {
    const doc = docWith(() => {
      throw new Error('blocked');
    });
    expect(webglAvailable(doc)).toBe(false);
  });

  it('copes with a context that cannot be released', () => {
    const doc = docWith(() => ({ getExtension: () => null }));
    expect(webglAvailable(doc)).toBe(true);
  });
});

describe('flatViewRequested', () => {
  it('reads the view from the address', () => {
    expect(flatViewRequested('?view=flat')).toBe(true);
    expect(flatViewRequested('?view=3d')).toBe(false);
    expect(flatViewRequested('')).toBe(false);
  });
});
