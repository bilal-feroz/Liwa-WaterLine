import { describe, expect, it } from 'vitest';
import { waterline } from '../model/volume';
import { tankCaptions } from './tankCaptions';

const w = (chosenMinutes: number) => waterline({ usualMinutes: 50, chosenMinutes, flowLpm: 60 });
const issue = { decision: 'issue', minutes: 40 } as const;
const hold = { decision: 'hold', minutes: 50 } as const;

describe('tankCaptions', () => {
  it('describes the slab as a difference between two schedules', () => {
    const captions = tankCaptions(w(40), issue, true);
    expect(captions.slab).toBe('10-minute difference');
    expect(captions.water).toBe('40-minute run');
    expect(captions.plan).toBe('Farm plan: 40 min');
    expect(captions.hold).toBe(false);
  });

  it('has no plan label before the reveal', () => {
    expect(tankCaptions(w(40), issue, false).plan).toBe('');
  });

  it('calls a longer run extra minutes on top of the usual run', () => {
    const captions = tankCaptions(w(55), issue, false);
    expect(captions.slab).toBe('5 extra minutes');
    expect(captions.water).toBe('50-minute usual run');
  });

  it('uses the singular for one extra minute', () => {
    expect(tankCaptions(w(51), issue, false).slab).toBe('1 extra minute');
  });

  it('marks a held reduction on the slab and the plan line', () => {
    const captions = tankCaptions(w(40), hold, true);
    expect(captions.slab).toBe('reduction on hold');
    expect(captions.plan).toBe('Hold: keep 50 min');
    expect(captions.hold).toBe(true);
  });

  it('does not call the slab held before the plan is revealed', () => {
    expect(tankCaptions(w(40), hold, false).slab).toBe('10-minute difference');
  });
});
