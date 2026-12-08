import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { farmLayout } from './layout';
import { PIPE, pipeLength, pipeNetwork } from './network';

const layout = farmLayout(BLOCK_A);
const network = pipeNetwork(layout);

describe('the pipe network', () => {
  it('puts one bubbler at every palm, in palm order', () => {
    expect(network.outlets).toHaveLength(layout.palms.length);
    network.outlets.forEach((outlet, index) => expect(outlet.palm).toBe(index));
  });

  it('stands each bubbler inside its own basin, clear of the trunk', () => {
    for (const outlet of network.outlets) {
      const palm = layout.palms[outlet.palm]!;
      const fromTrunk = Math.hypot(outlet.x - palm.x, outlet.z - palm.z);
      expect(fromTrunk).toBeGreaterThan(0.5);
      expect(fromTrunk).toBeLessThan(network.basinRadius - 0.4);
    }
  });

  it('runs one lateral up every palm column', () => {
    const laterals = network.pipes.filter((pipe) => pipe.radius === PIPE.lateral);
    expect(laterals).toHaveLength(layout.columns.length);
    for (const lateral of laterals) {
      // Up the block, away from the header.
      expect(lateral.from[2]).toBe(network.headerZ);
      expect(lateral.to[2]).toBeLessThan(Math.min(...layout.palms.map((palm) => palm.z)));
    }
  });

  it('measures every pipe from the pump', () => {
    const [first, header] = network.pipes;
    expect(first!.start).toBe(0);
    expect(header!.start).toBeCloseTo(pipeLength(first!));
    for (const pipe of network.pipes) expect(pipe.start).toBeGreaterThanOrEqual(0);
  });

  it('reaches the palms nearest the pump first', () => {
    const [px, , pz] = layout.pump;
    const byPipe = [...network.outlets].sort((a, b) => a.distance - b.distance);
    const nearest = byPipe[0]!;
    const farthest = byPipe[byPipe.length - 1]!;
    const crow = (x: number, z: number) => Math.hypot(x - px, z - pz);
    expect(crow(nearest.x, nearest.z)).toBeLessThan(crow(farthest.x, farthest.z));
    expect(network.reach).toBe(farthest.distance);
  });

  it('is never shorter by pipe than in a straight line', () => {
    const [sx, , sz] = network.source;
    for (const outlet of network.outlets) {
      expect(outlet.distance).toBeGreaterThanOrEqual(Math.hypot(outlet.x - sx, outlet.z - sz) - 1e-9);
    }
  });

  it('keeps the header clear of the first row of basins', () => {
    const frontRow = Math.max(...layout.palms.map((palm) => palm.z));
    expect(network.headerZ - frontRow).toBeGreaterThan(network.basinRadius);
  });

  it('feeds the tank from the header', () => {
    expect(network.feed[2]).toBe(network.headerZ);
    expect(Math.abs(network.feed[0] - layout.tank[0])).toBeLessThan(0.5);
  });

  it('follows the block record', () => {
    const wide = pipeNetwork(farmLayout({ ...BLOCK_A, palms: 48, rowSpacingM: 9, palmSpacingM: 7 }));
    expect(wide.outlets).toHaveLength(48);
    expect(wide.reach).toBeGreaterThan(network.reach);
  });

  it('copes with a single palm', () => {
    const one = pipeNetwork(farmLayout({ ...BLOCK_A, palms: 1 }));
    expect(one.outlets).toHaveLength(1);
    expect(one.reach).toBeGreaterThan(0);
  });
});
