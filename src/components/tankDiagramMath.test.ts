import { describe, expect, it } from 'vitest';
import { waterline } from '../model/volume';
import { DIAGRAM, FIGURE_HEIGHT_M, tankDiagramLayout } from './tankDiagramMath';

const layoutFor = (chosenMinutes: number, planHeightM: number | null = null, usualMinutes = 50) =>
  tankDiagramLayout({
    waterline: waterline({ usualMinutes, chosenMinutes, flowLpm: 60 }),
    planHeightM,
  });

describe('tankDiagramLayout', () => {
  it('draws the tank one metre wide and as tall as the usual run', () => {
    const { tank, scale } = layoutFor(40);
    expect(tank.width).toBeCloseTo(scale);
    expect(tank.height).toBeCloseTo(3 * scale); // 3,000 L on 1 m²
    expect(tank.y + tank.height).toBeCloseTo(DIAGRAM.ground);
  });

  it('keeps water and slab in proportion to their litres', () => {
    const { water, slab } = layoutFor(40);
    expect(water).not.toBeNull();
    expect(slab).not.toBeNull();
    expect(water!.height / slab!.height).toBeCloseTo(2400 / 600);
  });

  it('floats the slab above the water it was cut from', () => {
    const { water, slab } = layoutFor(40);
    expect(slab!.y + slab!.height).toBeCloseTo(water!.y - DIAGRAM.slabGap);
  });

  it('has no slab when the dial matches the usual run', () => {
    const { slab, water, tank } = layoutFor(50);
    expect(slab).toBeNull();
    expect(water!.height).toBeCloseTo(tank.height);
  });

  it('has no water when the dial is at zero', () => {
    const { water, slab, tank } = layoutFor(0);
    expect(water).toBeNull();
    expect(slab!.height).toBeCloseTo(tank.height);
  });

  it('puts extra minutes above the usual line', () => {
    const { tank, slab } = layoutFor(60);
    expect(slab!.y + slab!.height).toBeLessThan(tank.y);
  });

  it('stays inside the drawing for a long run', () => {
    const { slab, tank, figure } = layoutFor(120, null, 100);
    expect(Math.min(slab!.y, tank.y, figure.y)).toBeGreaterThanOrEqual(DIAGRAM.top - 0.001);
  });

  it('does not blow a short run up beyond the largest scale', () => {
    const { scale } = layoutFor(5, null, 10);
    expect(scale).toBe(DIAGRAM.maxScale);
  });

  it('draws the person to the same scale as the water', () => {
    const { figure, scale } = layoutFor(40);
    expect(figure.height).toBeCloseTo(FIGURE_HEIGHT_M * scale);
    expect(figure.y + figure.height).toBeCloseTo(DIAGRAM.ground);
  });

  it('places the plan line at the plan’s height', () => {
    const { planY, scale } = layoutFor(40, 2.4);
    expect(planY).toBeCloseTo(DIAGRAM.ground - 2.4 * scale);
    expect(layoutFor(40).planY).toBeNull();
  });

  it('keeps its size when the dial leaves the usual run', () => {
    expect(layoutFor(49).scale).toBeCloseTo(layoutFor(50).scale);
  });

  it('rests water past the usual run on the column while a run plays', () => {
    const { water, slab } = tankDiagramLayout({
      waterline: { usualHeightM: 3, baseHeightM: 3, slabHeightM: 0.3 },
      planHeightM: null,
      lifted: false,
    });
    expect(slab!.y + slab!.height).toBeCloseTo(water!.y);
  });

  it('keeps its scale while a run fills toward a taller column', () => {
    const filling = (pumpedM: number) =>
      tankDiagramLayout({
        waterline: { usualHeightM: 3, baseHeightM: Math.min(pumpedM, 3), slabHeightM: Math.max(0, pumpedM - 3) },
        planHeightM: null,
        lifted: false,
        reserveHeightM: 3.6,
      }).scale;
    expect(filling(0.5)).toBeCloseTo(filling(3.6));
  });

  it('marks each whole 1,000 L below the top of the tank', () => {
    expect(layoutFor(40).marks).toHaveLength(2); // 1,000 L and 2,000 L in a 3,000 L tank
  });
});
