import { describe, expect, it } from 'vitest';
import { columnHeightM, palmShareLitres, runLitres, waterline } from './volume';

describe('runLitres', () => {
  it('gives 2,400 L for the 40-minute plan at 60 L/min', () => {
    expect(runLitres(40, 60)).toBe(2400);
  });

  it('gives 3,000 L for the usual 50-minute run', () => {
    expect(runLitres(50, 60)).toBe(3000);
  });
});

describe('columnHeightM', () => {
  it('stands 600 L sixty centimetres tall on one square metre', () => {
    expect(columnHeightM(600)).toBeCloseTo(0.6, 10);
  });

  it('halves the height on a two square metre footprint', () => {
    expect(columnHeightM(600, 2)).toBeCloseTo(0.3, 10);
  });
});

describe('palmShareLitres', () => {
  it('shares the usual 3,000 L run as 150 L a palm across 20 palms', () => {
    expect(palmShareLitres(3000, 20)).toBe(150);
  });

  it('shares the 2,400 L plan as 120 L a palm', () => {
    expect(palmShareLitres(2400, 20)).toBe(120);
  });

  it('refuses a block with no palms', () => {
    expect(() => palmShareLitres(3000, 0)).toThrow(RangeError);
  });
});

describe('waterline', () => {
  it('floats a 600 L slab when the dial is turned back ten minutes', () => {
    const w = waterline({ usualMinutes: 50, chosenMinutes: 40, flowLpm: 60 });
    expect(w.direction).toBe('less');
    expect(w.differenceMinutes).toBe(-10);
    expect(w.baseLitres).toBe(2400);
    expect(w.slabLitres).toBe(600);
    expect(w.baseHeightM).toBeCloseTo(2.4, 10);
    expect(w.slabHeightM).toBeCloseTo(0.6, 10);
    expect(w.usualHeightM).toBeCloseTo(3, 10);
  });

  it('puts the extra above the usual run when the dial is turned up', () => {
    const w = waterline({ usualMinutes: 50, chosenMinutes: 55, flowLpm: 60 });
    expect(w.direction).toBe('more');
    expect(w.baseLitres).toBe(3000);
    expect(w.slabLitres).toBe(300);
  });

  it('has no slab when the dial matches the usual run', () => {
    const w = waterline({ usualMinutes: 50, chosenMinutes: 50, flowLpm: 60 });
    expect(w.direction).toBe('same');
    expect(w.slabLitres).toBe(0);
  });
});
