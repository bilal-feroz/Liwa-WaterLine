import { BoxGeometry, CylinderGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { assemble } from './assemble';

describe('assembling a prop from primitives', () => {
  it('keeps every triangle of every shape', () => {
    const merged = assemble([
      { geometry: new BoxGeometry(1, 1, 1), color: '#ff0000' },
      { geometry: new BoxGeometry(1, 1, 1), color: '#00ff00', position: [2, 0, 0] },
    ]);
    // A box is 12 triangles.
    expect(merged.getAttribute('position').count).toBe(2 * 12 * 3);
  });

  it('moves, turns and scales each shape into place', () => {
    const merged = assemble([
      { geometry: new BoxGeometry(1, 1, 1), color: '#ffffff', position: [10, 0, 0], scale: [2, 4, 6] },
    ]);
    merged.computeBoundingBox();
    const box = merged.boundingBox!;
    expect(box.min.toArray()).toEqual([9, -2, -3]);
    expect(box.max.toArray()).toEqual([11, 2, 3]);
  });

  it('lays a cylinder on its side when asked', () => {
    const merged = assemble([
      { geometry: new CylinderGeometry(0.5, 0.5, 4, 8), color: '#ffffff', rotation: [0, 0, Math.PI / 2] },
    ]);
    merged.computeBoundingBox();
    const box = merged.boundingBox!;
    expect(box.max.x - box.min.x).toBeCloseTo(4);
    expect(box.max.y - box.min.y).toBeCloseTo(1);
  });

  it('paints each shape its own colour', () => {
    const merged = assemble([
      { geometry: new BoxGeometry(1, 1, 1), color: '#ff0000' },
      { geometry: new BoxGeometry(1, 1, 1), color: '#0000ff' },
    ]);
    const color = merged.getAttribute('color');
    expect([color.getX(0), color.getY(0), color.getZ(0)]).toEqual([1, 0, 0]);
    const last = color.count - 1;
    expect([color.getX(last), color.getY(last), color.getZ(last)]).toEqual([0, 0, 1]);
  });

  it('carries only the attributes every shape shares', () => {
    const merged = assemble([{ geometry: new BoxGeometry(1, 1, 1), color: '#ffffff' }]);
    expect(Object.keys(merged.attributes).sort()).toEqual(['color', 'normal', 'position']);
  });

  it('returns an empty mesh for no shapes', () => {
    expect(assemble([]).getAttribute('position')).toBeUndefined();
  });
});
