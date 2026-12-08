import { describe, expect, it } from 'vitest';
import { assemble } from './assemble';
import { FIGURE_HEIGHT_M, figureParts } from './figureParts';

describe('the scale figure', () => {
  const geometry = assemble(figureParts());
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;

  it('stands exactly 1.70 m tall, feet on the ground', () => {
    expect(FIGURE_HEIGHT_M).toBe(1.7);
    expect(box.min.y).toBeCloseTo(0, 6);
    expect(box.max.y).toBeCloseTo(1.7, 3);
  });

  it('is about as wide as a person', () => {
    const width = box.max.x - box.min.x;
    expect(width).toBeGreaterThan(0.45);
    expect(width).toBeLessThan(0.7);
  });
});
