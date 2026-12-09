import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import {
  birdShape,
  BODY_HALF_WIDTH,
  flock,
  LOOP_SWELL_M,
  LOOP_WOBBLE,
  LOWEST_FLIGHT_M,
} from './birdFlight';
import { farmLayout } from './layout';

const layout = farmLayout(BLOCK_A);

describe('flock', () => {
  it('is the same sky every time it is asked for', () => {
    expect(flock(layout)).toEqual(flock(layout));
  });

  it('keeps every bird above the crowns at the lowest point of its loop', () => {
    for (const bird of flock(layout)) {
      expect(bird.height - LOOP_SWELL_M).toBeGreaterThanOrEqual(LOWEST_FLIGHT_M);
    }
  });

  it('keeps every loop inside the modelled desert', () => {
    for (const bird of flock(layout)) {
      const farthest = Math.hypot(bird.centreX, bird.centreZ) + bird.radius * (1 + LOOP_WOBBLE);
      expect(bird.radius * (1 - LOOP_WOBBLE)).toBeGreaterThan(5);
      expect(farthest).toBeLessThan(layout.reach / 2);
    }
  });

  it('has a flock that flaps and larger birds that mostly glide', () => {
    const birds = flock(layout);
    const flappers = birds.filter((bird) => bird.glide === 0);
    const soarers = birds.filter((bird) => bird.glide === 1);
    expect(flappers.length).toBeGreaterThanOrEqual(4);
    expect(soarers.length).toBeGreaterThanOrEqual(1);
    expect(Math.min(...soarers.map((bird) => bird.span))).toBeGreaterThan(
      Math.max(...flappers.map((bird) => bird.span)),
    );
    expect(Math.min(...soarers.map((bird) => bird.height))).toBeGreaterThan(
      Math.max(...flappers.map((bird) => bird.height)),
    );
  });

  it('flies the flock together: one way round, at one pace, close on the loop', () => {
    const flappers = flock(layout).filter((bird) => bird.glide === 0);
    const [lead] = flappers;
    if (!lead) throw new Error('no flock');
    for (const bird of flappers) {
      expect(bird.turn).toBe(lead.turn);
      // No more than a few wingbeats behind the leader.
      expect(Math.abs(bird.phase - lead.phase) * bird.radius).toBeLessThan(30);
    }
  });

  it('flies at a speed a bird could hold', () => {
    for (const bird of flock(layout)) {
      const speed = Math.abs(bird.turn) * bird.radius;
      expect(speed).toBeGreaterThan(4);
      expect(speed).toBeLessThan(16);
    }
  });

  it('follows the block when it is larger', () => {
    const wide = farmLayout({ ...BLOCK_A, palms: 120 });
    const near = Math.max(...flock(layout).map((bird) => bird.radius));
    const far = Math.max(...flock(wide).map((bird) => bird.radius));
    expect(far).toBeGreaterThan(near);
  });
});

describe('birdShape', () => {
  const shape = birdShape();
  const count = shape.positions.length / 3;

  it('is made of whole triangles that point at real corners', () => {
    expect(shape.positions.length % 3).toBe(0);
    expect(shape.indices.length % 3).toBe(0);
    for (const index of shape.indices) {
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(count);
    }
  });

  it('is the same on both sides and one half span wide', () => {
    const xs = shape.positions.filter((_, i) => i % 3 === 0);
    expect(Math.max(...xs)).toBe(1);
    expect(Math.min(...xs)).toBe(-1);
    // Zero has no other side, and must not come back as minus zero.
    const mirrored = xs.map((x) => (x === 0 ? 0 : -x)).sort((a, b) => a - b);
    expect([...xs].sort((a, b) => a - b)).toEqual(mirrored);
  });

  it('gives the body depth, so a bird seen edge on is still there', () => {
    const ys = shape.positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeGreaterThan(0);
    expect(Math.min(...ys)).toBeLessThan(0);
  });

  it('keeps the wing roots inside the part that does not flap', () => {
    // The body is the widest thing that stays still; the wings start within it.
    const wingRoots = shape.positions.filter((x, i) => i % 3 === 0 && Math.abs(x) > 0 && Math.abs(x) < 0.1);
    expect(wingRoots.some((x) => Math.abs(x) <= BODY_HALF_WIDTH)).toBe(true);
  });

  it('has no triangle with a repeated corner', () => {
    for (let i = 0; i < shape.indices.length; i += 3) {
      const [a, b, c] = shape.indices.slice(i, i + 3);
      expect(new Set([a, b, c]).size).toBe(3);
    }
  });
});
