import { describe, expect, it } from 'vitest';
import type { Vec3 } from './layout';
import { clampOrbit, MAX_ZOOM, MIN_ZOOM, nearestTurn, NO_ORBIT, orbitPosition } from './orbitMath';

const target: Vec3 = [2, 1, -3];
const position: Vec3 = [2, 5, 9]; // 12 m in front, 4 m up
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('orbitPosition', () => {
  it('leaves a shot exactly as framed when nothing has been turned', () => {
    const at = orbitPosition(position, target, NO_ORBIT);
    for (let axis = 0; axis < 3; axis += 1) expect(at[axis]).toBeCloseTo(position[axis]!);
  });

  it('keeps its distance from the target while turning', () => {
    const at = orbitPosition(position, target, { yaw: 1.1, pitch: 0.2, zoom: 1 });
    expect(distance(at, target)).toBeCloseTo(distance(position, target));
  });

  it('carries the camera round to its right for a positive turn', () => {
    // The camera starts on +z looking at -z, so its right is +x.
    const at = orbitPosition(position, target, { yaw: 0.4, pitch: 0, zoom: 1 });
    expect(at[0]).toBeGreaterThan(position[0]);
    expect(at[1]).toBeCloseTo(position[1]);
  });

  it('comes back to where it started after a full turn', () => {
    const at = orbitPosition(position, target, { yaw: Math.PI * 2, pitch: 0, zoom: 1 });
    for (let axis = 0; axis < 3; axis += 1) expect(at[axis]).toBeCloseTo(position[axis]!);
  });

  it('lifts the camera for a positive tilt, and never past overhead', () => {
    const lifted = orbitPosition(position, target, { yaw: 0, pitch: 0.3, zoom: 1 });
    expect(lifted[1]).toBeGreaterThan(position[1]);

    const overhead = orbitPosition(position, target, { yaw: 0, pitch: 9, zoom: 1 });
    expect(Math.hypot(overhead[0] - target[0], overhead[2] - target[2])).toBeGreaterThan(0.5);
  });

  it('never drops the camera below its target for a shot framed from above', () => {
    const low = orbitPosition(position, target, { yaw: 0, pitch: -9, zoom: 1 });
    expect(low[1]).toBeGreaterThan(target[1]);
  });

  it('lets a shot that looks up from below keep its own angle', () => {
    const below: Vec3 = [2, 0, 9]; // camera a metre under the target
    const at = orbitPosition(below, target, NO_ORBIT);
    expect(at[1]).toBeCloseTo(0);
  });

  it('moves in and out along the same line, within limits', () => {
    const near = orbitPosition(position, target, { yaw: 0, pitch: 0, zoom: 0.5 });
    expect(distance(near, target)).toBeCloseTo(distance(position, target) * 0.5);

    const tooNear = orbitPosition(position, target, { yaw: 0, pitch: 0, zoom: 0.01 });
    expect(distance(tooNear, target)).toBeCloseTo(distance(position, target) * MIN_ZOOM);
    const tooFar = orbitPosition(position, target, { yaw: 0, pitch: 0, zoom: 50 });
    expect(distance(tooFar, target)).toBeCloseTo(distance(position, target) * MAX_ZOOM);
  });
});

describe('nearestTurn', () => {
  it('unwinds whole turns so the camera takes the short way home', () => {
    expect(nearestTurn(Math.PI * 2 + 0.3)).toBeCloseTo(0.3);
    expect(nearestTurn(-Math.PI * 4 - 0.2)).toBeCloseTo(-0.2);
    expect(Math.abs(nearestTurn(3.5))).toBeLessThanOrEqual(Math.PI);
  });
});

describe('clampOrbit', () => {
  it('holds the tilt and the zoom inside their limits and leaves the turn free', () => {
    const held = clampOrbit({ yaw: 12, pitch: -5, zoom: 0 });
    expect(held.yaw).toBe(12);
    expect(held.pitch).toBeGreaterThan(-1.5);
    expect(held.zoom).toBe(MIN_ZOOM);
  });
});
