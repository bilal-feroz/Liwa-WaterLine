import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { farmLayout } from './layout';
import {
  buildBunchGeometry,
  buildFrondGeometry,
  buildTrunksGeometry,
  bunchesPerPalm,
  FROND_DROOPS,
  frondsPerPalm,
  palmSpec,
  trunkPoint,
  trunkRadius,
} from './palmGeometry';

const layout = farmLayout(BLOCK_A);
const site = layout.palms[0]!;

describe('palmSpec', () => {
  const palm = palmSpec(site, layout.crownRadius);

  it('is the same palm every time it is asked for', () => {
    expect(palmSpec(site, layout.crownRadius)).toEqual(palm);
  });

  it('differs from its neighbour', () => {
    const neighbour = palmSpec(layout.palms[1]!, layout.crownRadius);
    expect(neighbour.height).not.toBe(palm.height);
  });

  it('stands on its site', () => {
    expect(palm.x).toBe(site.x);
    expect(palm.z).toBe(site.z);
  });

  it('is as tall as a date palm in a working block', () => {
    for (const each of layout.palms) {
      const { height } = palmSpec(each, layout.crownRadius);
      expect(height).toBeGreaterThanOrEqual(4.6);
      expect(height).toBeLessThanOrEqual(6.2);
    }
  });

  it('carries the promised number of fronds and bunches', () => {
    expect(palm.fronds).toHaveLength(frondsPerPalm('full'));
    expect(palm.bunches).toHaveLength(bunchesPerPalm('full'));
    const light = palmSpec(site, layout.crownRadius, 'light');
    expect(light.fronds).toHaveLength(frondsPerPalm('light'));
    expect(light.fronds.length).toBeLessThan(palm.fronds.length);
  });

  it('sizes fronds to the recorded crown', () => {
    const longest = Math.max(...palm.fronds.map((frond) => frond.length));
    expect(longest).toBeGreaterThan(layout.crownRadius);
    expect(longest).toBeLessThan(layout.crownRadius * 1.3);
  });

  it('hangs dry fronds below the horizon', () => {
    const dead = palm.fronds.filter((frond) => frond.dead);
    expect(dead.length).toBeGreaterThan(0);
    for (const frond of dead) expect(frond.pitch).toBeLessThan(-0.7);
  });
});

describe('trunk', () => {
  const palm = palmSpec(site, layout.crownRadius);

  it('runs from the foot of the site to the crown', () => {
    expect(trunkPoint(palm, 0)).toEqual([site.x, 0, site.z]);
    const [x, y, z] = trunkPoint(palm, 1);
    expect(y).toBe(palm.height);
    expect(Math.hypot(x - site.x, z - site.z)).toBeLessThan(0.6);
  });

  it('flares at the foot and swells under the crown', () => {
    expect(trunkRadius(palm, 0)).toBeGreaterThan(trunkRadius(palm, 0.5));
    expect(trunkRadius(palm, 1)).toBeGreaterThan(trunkRadius(palm, 0.7));
  });

  it('builds every trunk into one indexed mesh', () => {
    const palms = layout.palms.map((each) => palmSpec(each, layout.crownRadius));
    const geometry = buildTrunksGeometry(palms);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.min.y).toBe(0);
    expect(box.max.y).toBeGreaterThan(5);
    expect(box.min.x).toBeLessThan(-12);
    expect(box.max.x).toBeGreaterThan(12);
    expect(geometry.getAttribute('color').count).toBe(geometry.getAttribute('position').count);
  });
});

describe('buildFrondGeometry', () => {
  it('is one unit long along the midrib whatever the droop', () => {
    for (const droop of FROND_DROOPS) {
      const geometry = buildFrondGeometry(droop);
      const position = geometry.getAttribute('position');
      const frond = geometry.getAttribute('aFrond');
      // The last midrib vertex is the first with t = 1.
      let tip = -1;
      for (let i = 0; i < frond.count; i += 1) {
        if (frond.getX(i) === 1 && frond.getY(i) === 0) {
          tip = i;
          break;
        }
      }
      expect(tip).toBeGreaterThan(0);
      const reach = Math.hypot(position.getX(tip), position.getY(tip));
      // A bent midrib of length 1 ends less than 1 from its root, but not much less.
      expect(reach).toBeLessThanOrEqual(1.0001);
      expect(reach).toBeGreaterThan(0.75);
    }
  });

  it('bends further toward the ground the older the frond', () => {
    const lowest = FROND_DROOPS.map((droop) => {
      const geometry = buildFrondGeometry(droop);
      geometry.computeBoundingBox();
      return geometry.boundingBox!.min.y;
    });
    for (let i = 1; i < lowest.length; i += 1) expect(lowest[i]!).toBeLessThan(lowest[i - 1]!);
  });

  it('spreads leaflets to both sides of the midrib', () => {
    const geometry = buildFrondGeometry(0.7);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.max.z).toBeGreaterThan(0.12);
    expect(box.min.z).toBeCloseTo(-box.max.z, 10);
  });

  it('gives every vertex a unit normal and a wind weight', () => {
    const geometry = buildFrondGeometry(1.15);
    const normal = geometry.getAttribute('normal');
    const frond = geometry.getAttribute('aFrond');
    expect(frond.count).toBe(normal.count);
    for (let i = 0; i < normal.count; i += 1) {
      expect(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))).toBeCloseTo(1, 6);
      expect(frond.getX(i)).toBeGreaterThanOrEqual(0);
      expect(frond.getX(i)).toBeLessThanOrEqual(1);
    }
  });
});

describe('buildBunchGeometry', () => {
  it('hangs the fruit below its stalk', () => {
    const geometry = buildBunchGeometry();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.max.y).toBeLessThan(0.1);
    expect(box.min.y).toBeLessThan(-0.7);
    expect(box.max.x).toBeLessThan(0.75);
  });
});
