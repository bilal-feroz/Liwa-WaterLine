import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { farmLayout } from './layout';
import {
  buildTerrainGeometry,
  gridAxis,
  groundHeight,
  groundNormal,
  padDistance,
  smoothstep,
} from './terrainGeometry';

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

describe('padDistance', () => {
  it('is zero on the pad and grows away from it', () => {
    const { pad } = layout;
    expect(padDistance(0, 0, layout)).toBe(0);
    expect(padDistance(pad.maxX, pad.maxZ, layout)).toBe(0);
    expect(padDistance(pad.minX - 12, 0, layout)).toBeCloseTo(12, 10);
    expect(padDistance(pad.maxX + 3, pad.maxZ + 4, layout)).toBeCloseTo(5, 10);
  });
});

describe('groundHeight', () => {
  it('keeps the worked ground flat under every palm, the tank and the yard', () => {
    for (const palm of layout.palms) expect(groundHeight(palm.x, palm.z, layout)).toBe(0);
    for (const [x, , z] of [layout.tank, layout.pump, layout.yard.house, layout.yard.pickup]) {
      expect(groundHeight(x, z, layout)).toBe(0);
    }
  });

  it('leaves the pad without a step', () => {
    const { pad } = layout;
    expect(groundHeight(pad.minX - 0.5, 0, layout)).toBeLessThan(0.05);
    expect(groundHeight(0, pad.maxZ + 0.5, layout)).toBeLessThan(0.05);
  });

  it('raises tall dunes behind the farm', () => {
    let tallest = 0;
    for (let x = -150; x <= 150; x += 10) {
      for (let z = layout.pad.minZ - 60; z >= layout.pad.minZ - 260; z -= 10) {
        tallest = Math.max(tallest, groundHeight(x, z, layout));
      }
    }
    expect(tallest).toBeGreaterThan(15);
  });

  it('keeps the sand low in front, where the cameras stand', () => {
    for (let x = -40; x <= 80; x += 8) {
      for (let z = layout.pad.maxZ + 5; z <= layout.pad.maxZ + 60; z += 8) {
        expect(groundHeight(x, z, layout)).toBeLessThan(8);
      }
    }
  });

  it('never drops below the pad', () => {
    for (let x = -300; x <= 300; x += 23) {
      for (let z = -300; z <= 300; z += 23) expect(groundHeight(x, z, layout)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('groundNormal', () => {
  it('points straight up on the pad', () => {
    const [nx, ny, nz] = groundNormal(0, 0, layout);
    expect(nx).toBeCloseTo(0, 12);
    expect(ny).toBe(1);
    expect(nz).toBeCloseTo(0, 12);
  });

  it('is a unit vector that leans away from a slope', () => {
    const [nx, ny, nz] = groundNormal(-40, layout.pad.minZ - 90, layout);
    expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 10);
    expect(ny).toBeGreaterThan(0.5);
  });
});

describe('gridAxis', () => {
  const axis = gridAxis(5, 40, 400);

  it('runs from one end of the desert to the other, in order', () => {
    expect(axis[0]).toBeCloseTo(-395, 6);
    expect(axis.at(-1)).toBeCloseTo(405, 6);
    for (let i = 1; i < axis.length; i += 1) expect(axis[i]!).toBeGreaterThan(axis[i - 1]!);
  });

  it('is fine near the farm and coarse at the horizon', () => {
    const middle = Math.floor(axis.length / 2);
    expect(axis[middle + 1]! - axis[middle]!).toBeCloseTo(1.25, 6);
    expect(axis.at(-1)! - axis.at(-2)!).toBeGreaterThan(20);
  });

  it('stays small enough for a phone', () => {
    expect(axis.length).toBeLessThan(170);
  });
});

describe('buildTerrainGeometry', () => {
  it('covers the desert with a coloured, indexed sheet', () => {
    const geometry = buildTerrainGeometry(layout, 2.5);
    const position = geometry.getAttribute('position');
    expect(position.count).toBeGreaterThan(1000);
    expect(geometry.getAttribute('color').count).toBe(position.count);
    expect(geometry.getAttribute('normal').count).toBe(position.count);
    expect(geometry.getAttribute('aSand').count).toBe(position.count);
    expect(geometry.getIndex()?.count).toBeGreaterThan(0);

    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    expect(box?.max.x).toBeGreaterThan(layout.pad.maxX + 300);
    expect(box?.min.z).toBeLessThan(layout.pad.minZ - 300);
  });
});
