import { describe, expect, it } from 'vitest';
import { angleForValue, angleFromOffset, polar, valueFromAngle } from './dialMath';

const scale = { min: 0, max: 60, step: 1 };

describe('angleForValue', () => {
  it('spans 240 degrees from minimum to maximum', () => {
    expect(angleForValue(0, 0, 60)).toBe(-120);
    expect(angleForValue(30, 0, 60)).toBe(0);
    expect(angleForValue(60, 0, 60)).toBe(120);
  });

  it('clamps values outside the scale', () => {
    expect(angleForValue(90, 0, 60)).toBe(120);
    expect(angleForValue(-5, 0, 60)).toBe(-120);
  });
});

describe('polar', () => {
  it('puts zero degrees straight up', () => {
    const point = polar(120, 120, 100, 0);
    expect(point.x).toBeCloseTo(120, 6);
    expect(point.y).toBeCloseTo(20, 6);
  });

  it('puts ninety degrees to the right', () => {
    const point = polar(120, 120, 100, 90);
    expect(point.x).toBeCloseTo(220, 6);
    expect(point.y).toBeCloseTo(120, 6);
  });
});

describe('angleFromOffset', () => {
  it('reads up, right and left', () => {
    expect(angleFromOffset(0, -10)).toBeCloseTo(0, 6);
    expect(angleFromOffset(10, 0)).toBeCloseTo(90, 6);
    expect(angleFromOffset(-10, 0)).toBeCloseTo(-90, 6);
  });
});

describe('valueFromAngle', () => {
  it('maps the top of the dial to the middle of the scale', () => {
    expect(valueFromAngle({ angle: 0, previous: 50, ...scale })).toBe(30);
  });

  it('finds 40 and 50 minutes', () => {
    expect(valueFromAngle({ angle: 40, previous: 50, ...scale })).toBe(40);
    expect(valueFromAngle({ angle: 80, previous: 40, ...scale })).toBe(50);
  });

  it('snaps to the step', () => {
    expect(valueFromAngle({ angle: 41, previous: 40, min: 0, max: 60, step: 5 })).toBe(40);
  });

  it('holds the maximum when the pointer drops into the gap from the right', () => {
    expect(valueFromAngle({ angle: 150, previous: 58, ...scale })).toBe(60);
    expect(valueFromAngle({ angle: -170, previous: 58, ...scale })).toBe(60);
  });

  it('holds zero when the pointer drops into the gap from the left', () => {
    expect(valueFromAngle({ angle: -150, previous: 3, ...scale })).toBe(0);
    expect(valueFromAngle({ angle: 170, previous: 3, ...scale })).toBe(0);
  });
});
