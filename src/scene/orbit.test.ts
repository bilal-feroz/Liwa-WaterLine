import { beforeEach, describe, expect, it } from 'vitest';
import { orbitGoal, orbitIdleFor, orbitTurned, resetOrbit, turnOrbit, zoomOrbit } from './orbit';
import { MAX_PITCH, MAX_ZOOM, MIN_ZOOM } from './orbitMath';

beforeEach(resetOrbit);

describe('turning the camera by hand', () => {
  it('starts on the shot as framed', () => {
    expect(orbitGoal).toEqual({ yaw: 0, pitch: 0, zoom: 1 });
    expect(orbitTurned()).toBe(false);
  });

  it('turns half-way round for a drag across the whole view', () => {
    turnOrbit(800, 0, 800, 1);
    expect(orbitGoal.yaw).toBeCloseTo(-Math.PI);
    expect(orbitTurned()).toBe(true);
  });

  it('lifts the camera when the scene is pulled down, within a limit', () => {
    turnOrbit(0, 100, 800, 1);
    expect(orbitGoal.pitch).toBeGreaterThan(0);
    turnOrbit(0, 100000, 800, 2);
    expect(orbitGoal.pitch).toBe(MAX_PITCH);
  });

  it('zooms by a factor and stops at the limits', () => {
    zoomOrbit(0.5, 1);
    expect(orbitGoal.zoom).toBeCloseTo(0.5);
    zoomOrbit(0.01, 2);
    expect(orbitGoal.zoom).toBe(MIN_ZOOM);
    zoomOrbit(1000, 3);
    expect(orbitGoal.zoom).toBe(MAX_ZOOM);
  });

  it('ignores a zoom that makes no sense', () => {
    zoomOrbit(0, 1);
    zoomOrbit(Number.NaN, 1);
    expect(orbitGoal.zoom).toBe(1);
  });

  it('remembers when it was last touched', () => {
    expect(orbitIdleFor(10)).toBe(Infinity);
    turnOrbit(10, 0, 800, 4);
    expect(orbitIdleFor(10)).toBe(6);
  });

  it('goes back to the shot when reset', () => {
    turnOrbit(120, 40, 800, 1);
    zoomOrbit(0.7, 1);
    resetOrbit();
    expect(orbitGoal).toEqual({ yaw: 0, pitch: 0, zoom: 1 });
    expect(orbitIdleFor(5)).toBe(Infinity);
  });
});
