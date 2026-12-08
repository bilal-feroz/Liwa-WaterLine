import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import {
  BANK_HEIGHT_M,
  BUBBLER_HEIGHT_M,
  buildBanksGeometry,
  buildBubblerGeometry,
  buildPipesGeometry,
} from './irrigationGeometry';
import { farmLayout } from './layout';
import { PIPE, pipeLength, pipeNetwork } from './network';

const layout = farmLayout(BLOCK_A);
const network = pipeNetwork(layout);

describe('the pipes as a mesh', () => {
  const geometry = buildPipesGeometry(network);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const along = geometry.getAttribute('aAlong');

  it('lies on the ground without sinking into it', () => {
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBeCloseTo(0, 5);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(PIPE.main * 2, 5);
  });

  it('measures water travel from zero at the pump to the far end', () => {
    let farthest = 0;
    let nearest = Infinity;
    for (let i = 0; i < along.count; i += 1) {
      farthest = Math.max(farthest, along.getX(i));
      nearest = Math.min(nearest, along.getX(i));
    }
    expect(nearest).toBe(0);
    const longest = Math.max(...network.pipes.map((pipe) => pipe.start + pipeLength(pipe)));
    expect(farthest).toBeCloseTo(longest);
  });

  it('has unit normals', () => {
    for (let i = 0; i < normal.count; i += 1) {
      expect(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))).toBeCloseTo(1, 5);
    }
  });

  it('faces every tube wall outward', () => {
    const index = geometry.getIndex()!;
    const a = new Vector3();
    const b = new Vector3();
    const c = new Vector3();
    const face = new Vector3();
    const out = new Vector3();
    for (let i = 0; i < index.count; i += 3) {
      const ia = index.getX(i);
      a.fromBufferAttribute(position, ia);
      b.fromBufferAttribute(position, index.getX(i + 1));
      c.fromBufferAttribute(position, index.getX(i + 2));
      face.crossVectors(b.sub(a), c.sub(a));
      out.fromBufferAttribute(normal, ia);
      expect(face.dot(out)).toBeGreaterThan(0);
    }
  });
});

describe('the basin banks', () => {
  const geometry = buildBanksGeometry(layout, network.basinRadius);
  const position = geometry.getAttribute('position');

  it('rises from the ground to about a hand above it', () => {
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBe(0);
    expect(geometry.boundingBox!.max.y).toBeGreaterThan(BANK_HEIGHT_M * 0.7);
    expect(geometry.boundingBox!.max.y).toBeLessThan(BANK_HEIGHT_M * 1.3);
  });

  it('rings every palm at roughly the basin radius', () => {
    const perPalm = position.count / layout.palms.length;
    layout.palms.forEach((palm, p) => {
      for (let i = p * perPalm; i < (p + 1) * perPalm; i += 1) {
        const r = Math.hypot(position.getX(i) - palm.x, position.getZ(i) - palm.z);
        expect(r).toBeGreaterThan(network.basinRadius * 0.7);
        expect(r).toBeLessThan(network.basinRadius * 1.4);
      }
    });
  });

  it('faces up', () => {
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i += 1) expect(normal.getY(i)).toBeGreaterThan(0);
  });

  it('is the same every time it is built', () => {
    const again = buildBanksGeometry(layout, network.basinRadius);
    expect(Array.from(again.getAttribute('position').array)).toEqual(Array.from(position.array));
  });
});

describe('a bubbler', () => {
  it('stands on the ground and tops out just above its outlet', () => {
    const geometry = buildBubblerGeometry();
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBeCloseTo(0);
    expect(geometry.boundingBox!.max.y).toBeGreaterThan(BUBBLER_HEIGHT_M);
    expect(geometry.boundingBox!.max.y).toBeLessThan(BUBBLER_HEIGHT_M + 0.1);
  });
});
