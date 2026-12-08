import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { farmLayout } from './layout';
import { buildTerrainGeometry, groundHeight, smoothstep } from './terrainGeometry';

const layout = farmLayout(BLOCK_A);

describe('smoothstep', () => {
  it('eases from 0 to 1 between the edges', () => {
    expect(smoothstep(0, 10, -1)).toBe(0);
    expect(smoothstep(0, 10, 5)).toBeCloseTo(0.5, 10);
    expect(smoothstep(0, 10, 11)).toBe(1);
  });

  it('accepts descending edges', () => {
    expect(smoothstep(10, 0, 11)).toBe(0);
    expect(smoothstep(10, 0, -1)).toBe(1);
  });
});

describe('groundHeight', () => {
  it('keeps the farmed ground flat under every palm and the tank', () => {
    for (const palm of layout.palms) expect(groundHeight(palm.x, palm.z, layout)).toBe(0);
    expect(groundHeight(layout.tank[0], layout.tank[2], layout)).toBe(0);
  });

  it('raises dunes behind the farm', () => {
    expect(groundHeight(0, -layout.halfZ - 22, layout)).toBeGreaterThan(2);
  });

  it('returns to zero along the island edge', () => {
    const { island } = layout;
    for (let z = island.minZ; z <= island.maxZ; z += 4) {
      expect(groundHeight(island.minX, z, layout)).toBeCloseTo(0, 10);
      expect(groundHeight(island.maxX, z, layout)).toBeCloseTo(0, 10);
    }
    for (let x = island.minX; x <= island.maxX; x += 4) {
      expect(groundHeight(x, island.minZ, layout)).toBeCloseTo(0, 10);
    }
  });
});

describe('buildTerrainGeometry', () => {
  it('covers the island with a coloured, indexed grid', () => {
    const geometry = buildTerrainGeometry(layout, 2);
    const position = geometry.getAttribute('position');
    const color = geometry.getAttribute('color');
    expect(position.count).toBeGreaterThan(100);
    expect(color.count).toBe(position.count);
    expect(geometry.getIndex()?.count).toBeGreaterThan(0);

    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    expect(box?.min.x).toBeCloseTo(layout.island.minX, 6);
    expect(box?.max.z).toBeCloseTo(layout.island.maxZ, 6);
    expect(box?.min.y).toBeGreaterThanOrEqual(0);
  });
});
