import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { farmLayout, MAX_DRAWN_PALMS } from './layout';

describe('farmLayout', () => {
  const layout = farmLayout(BLOCK_A);

  it('lays Block A out as 4 columns of 5 palms', () => {
    expect(layout.palms).toHaveLength(20);
    expect(layout.columns).toEqual([-12, -4, 4, 12]);
    expect(layout.rows).toBe(5);
  });

  it('keeps the recorded 8 m spacing', () => {
    const zs = [...new Set(layout.palms.map((palm) => palm.z))].sort((a, b) => a - b);
    expect(zs).toEqual([-16, -8, 0, 8, 16]);
  });

  it('sizes crowns to shade half the block', () => {
    const shaded = Math.PI * layout.crownRadius ** 2;
    expect(shaded / 64).toBeCloseTo(0.5, 6);
  });

  it('stands the tank clear of every trunk', () => {
    const [tx, , tz] = layout.tank;
    for (const palm of layout.palms) {
      expect(Math.hypot(palm.x - tx, palm.z - tz)).toBeGreaterThan(3);
    }
  });

  it('keeps the tank, the pump and the whole yard on flat ground', () => {
    const { pad, yard } = layout;
    const standing = [layout.tank, layout.figure, layout.pump, yard.house, yard.shelter, yard.pickup];
    for (const [x, , z] of standing) {
      expect(x).toBeGreaterThan(pad.minX);
      expect(x).toBeLessThan(pad.maxX);
      expect(z).toBeGreaterThan(pad.minZ);
      expect(z).toBeLessThan(pad.maxZ);
    }
  });

  it('keeps the yard clear of the palms', () => {
    const { yard } = layout;
    for (const [x, , z] of [yard.house, yard.shelter, yard.pickup]) {
      for (const palm of layout.palms) {
        expect(Math.hypot(palm.x - x, palm.z - z)).toBeGreaterThan(layout.crownRadius + 3);
      }
    }
  });

  it('models far more desert than farm', () => {
    expect(layout.reach).toBeGreaterThan(Math.max(layout.halfX, layout.halfZ) * 5);
  });

  it('puts an incomplete row at the back', () => {
    const odd = farmLayout({ ...BLOCK_A, palms: 18 });
    const backRow = Math.min(...odd.palms.map((palm) => palm.z));
    expect(odd.palms.filter((palm) => palm.z === backRow)).toHaveLength(2);
  });

  it('caps the number of palms drawn for very large blocks', () => {
    expect(farmLayout({ ...BLOCK_A, palms: 5000 }).palms).toHaveLength(MAX_DRAWN_PALMS);
  });
});
