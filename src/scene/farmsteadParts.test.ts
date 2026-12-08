import { describe, expect, it } from 'vitest';
import { assemble, type Part } from './assemble';
import {
  crateStack,
  fenceParts,
  HOUSE,
  houseParts,
  PICKUP,
  pickupParts,
  SHELTER,
  shelterParts,
} from './farmsteadParts';

const bounds = (parts: readonly Part[]) => {
  const geometry = assemble(parts);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};

describe('the farm store', () => {
  const box = bounds(houseParts());

  it('stands on the ground', () => {
    expect(box.min.y).toBeCloseTo(0, 6);
  });

  it('is a single storey with a tank on the roof', () => {
    expect(box.max.y).toBeGreaterThan(HOUSE.height + 1);
    expect(box.max.y).toBeLessThan(HOUSE.height + 2.2);
  });

  it('keeps close to its footprint', () => {
    expect(box.max.x - box.min.x).toBeLessThan(HOUSE.width + 1);
    // The step and the door shade reach forward of the wall.
    expect(box.max.z).toBeGreaterThan(HOUSE.depth / 2);
    expect(box.max.z - box.min.z).toBeLessThan(HOUSE.depth + 1.6);
  });
});

describe('the arish', () => {
  it('stands on the ground and shades a person', () => {
    const box = bounds(shelterParts());
    expect(box.min.y).toBeCloseTo(0, 2);
    expect(box.max.y).toBeGreaterThan(SHELTER.height);
    expect(box.max.y).toBeLessThan(SHELTER.height + 0.6);
  });

  it('is built the same way every time', () => {
    const first = assemble(shelterParts()).getAttribute('position').array;
    const second = assemble(shelterParts()).getAttribute('position').array;
    expect(Array.from(second)).toEqual(Array.from(first));
  });
});

describe('the pickup', () => {
  const box = bounds(pickupParts());

  it('sits on its tyres', () => {
    expect(box.min.y).toBeCloseTo(0, 6);
  });

  it('is the size of a pickup', () => {
    expect(box.max.z - box.min.z).toBeCloseTo(PICKUP.length + 0.14, 1);
    expect(box.max.x - box.min.x).toBeLessThan(PICKUP.width + 0.4);
    expect(box.max.y).toBeGreaterThan(1.5);
    expect(box.max.y).toBeLessThan(2);
  });
});

describe('crates', () => {
  it('stack upward from where they are put', () => {
    const one = bounds(crateStack([0, 0, 0], 1, 1));
    const three = bounds(crateStack([0, 0, 0], 3, 1));
    expect(one.min.y).toBeCloseTo(0.01, 2);
    expect(three.max.y).toBeGreaterThan(one.max.y + 0.5);
  });
});

describe('the frond windbreak', () => {
  it('runs the whole way between its two ends', () => {
    const box = bounds(fenceParts([0, 0, 0], [20, 0, 0], 1));
    expect(box.min.x).toBeLessThan(0.2);
    expect(box.max.x).toBeGreaterThan(19.8);
    expect(box.max.z - box.min.z).toBeLessThan(0.6);
  });

  it('turns to follow a fence that runs up the block', () => {
    const box = bounds(fenceParts([0, 0, 0], [0, 0, 20], 1));
    expect(box.max.z).toBeGreaterThan(19.8);
    expect(box.max.x - box.min.x).toBeLessThan(0.6);
  });

  it('is head height, with a ragged top', () => {
    const box = bounds(fenceParts([0, 0, 0], [20, 0, 0], 1));
    expect(box.min.y).toBeGreaterThan(-0.06);
    expect(box.max.y).toBeGreaterThan(1.9);
    expect(box.max.y).toBeLessThan(2.3);
  });

  it('is nothing at all between a point and itself', () => {
    expect(fenceParts([3, 0, 3], [3, 0, 3], 1)).toEqual([]);
  });
});
