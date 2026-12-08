import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { exampleLog } from '../data/exampleLog';
import { BASELINE_PERIOD, TRIAL_PERIOD } from '../data/periods';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import type { Block } from './block';
import { buildEvidence, evidenceCaveats, evidenceToJson, type EvidenceInput } from './evidence';
import type { PumpRun } from './pumpLog';
import { reviewPlan } from './review';
import type { VoiceNote } from './voices';
import { buildWeeklyPlan } from './weeklyPlan';

const periods = { baseline: BASELINE_PERIOD, trial: TRIAL_PERIOD };

const bothVoices: VoiceNote[] = [
  { id: 'v2', role: 'operator', date: '2026-12-15', answer: 'Block A, forty minutes.', change: '' },
  { id: 'v1', role: 'owner', date: '2026-12-14', answer: 'Yes.', change: 'Minutes first.' },
];

function input(patch: Partial<EvidenceInput> = {}, block: Block = BLOCK_A): EvidenceInput {
  const plan = buildWeeklyPlan(block, TRIAL_WEEK_WEATHER);
  return {
    block,
    plan,
    review: reviewPlan(block, plan),
    runs: exampleLog(block.id),
    periods,
    voices: bothVoices,
    generatedAt: '2026-12-19T08:00:00.000Z',
    ...patch,
  };
}

/** The example log as if it had been read off a meter at a measured block. */
const measuredBlock: Block = { ...BLOCK_A, synthetic: false };
const meteredRuns: PumpRun[] = exampleLog(BLOCK_A.id).map((run) => ({
  ...run,
  synthetic: false,
  meterLitres: run.actualMinutes * BLOCK_A.flowLpm,
}));

describe('buildEvidence', () => {
  it('carries the plan that was issued', () => {
    const { plan } = buildEvidence(input());
    expect(plan.issuedMinutes).toBe(40);
    expect(plan.usualMinutes).toBe(50);
    expect(plan.decision).toBe('issue');
    expect(plan.cropCoefficient).toBe(0.31);
    expect(plan.litresPerRun).toBe(2400);
    expect(plan.litresPerPalmPerRun).toBe(120);
  });

  it('shows both totals and the signed difference', () => {
    const { comparison } = buildEvidence(input());
    expect(comparison.comparable).toBe(true);
    expect(comparison.baseline.totalLitres).toBe(15000);
    expect(comparison.trial.totalLitres).toBe(12300);
    expect(comparison.baseline.litresPerPalmPerDay).toBe(150);
    expect(comparison.trial.litresPerPalmPerDay).toBe(123);
    expect(comparison.differenceLitresPerPalmPerDay).toBe(-27);
    expect(comparison.percentChange).toBe(-18);
  });

  it('gives the date range of each period', () => {
    const { comparison } = buildEvidence(input());
    expect(comparison.baseline).toMatchObject({ start: '2026-12-09', end: '2026-12-13', calendarDays: 5 });
    expect(comparison.trial).toMatchObject({ start: '2026-12-14', end: '2026-12-18', calendarDays: 5 });
  });

  it('withholds the difference when a day has no entry', () => {
    const runs = exampleLog(BLOCK_A.id).filter((run) => run.date !== '2026-12-16');
    const { comparison } = buildEvidence(input({ runs }));
    expect(comparison.comparable).toBe(false);
    expect(comparison.differenceLitresPerPalmPerDay).toBeNull();
    expect(comparison.percentChange).toBeNull();
    expect(comparison.trial.missingDays).toEqual(['2026-12-16']);
  });

  it('marks how each period’s volume was established', () => {
    expect(buildEvidence(input()).comparison.baseline.volumeBasis).toBe('runtime-x-flow-estimate');
    expect(buildEvidence(input({ runs: meteredRuns })).comparison.baseline.volumeBasis).toBe('meter');
    expect(buildEvidence(input({ runs: [] })).comparison.baseline.volumeBasis).toBe('no-entries');
  });

  it('lists the block’s runs oldest first and leaves other blocks out', () => {
    const other: PumpRun = { ...meteredRuns[0]!, id: 'other', blockId: 'block-b' };
    const { runs } = buildEvidence(input({ runs: [other, ...[...meteredRuns].reverse()] }));
    expect(runs).toHaveLength(10);
    expect(runs[0]?.date).toBe('2026-12-09');
    expect(runs[9]?.date).toBe('2026-12-18');
  });

  it('records a held reduction and what it is waiting for', () => {
    const noWell: Block = { ...BLOCK_A, wellEcDsM: null };
    const { plan } = buildEvidence(input({}, noWell));
    expect(plan.decision).toBe('hold');
    expect(plan.issuedMinutes).toBe(50);
    expect(plan.computedMinutes).toBe(40);
    expect(plan.heldFor).toEqual(['well-reading']);
  });

  it('includes both voices in date order', () => {
    const { voices } = buildEvidence(input());
    expect(voices.bothHeard).toBe(true);
    expect(voices.changesPrompted).toBe(1);
    expect(voices.notes.map((note) => note.id)).toEqual(['v1', 'v2']);
  });
});

describe('evidenceCaveats', () => {
  it('always says that water reduction remains unverified', () => {
    const caveats = evidenceCaveats(input({ runs: meteredRuns }, measuredBlock));
    expect(caveats).toHaveLength(1);
    expect(caveats[0]).toContain('Water reduction remains unverified');
  });

  it('flags the illustrative block and the synthetic log', () => {
    const caveats = evidenceCaveats(input()).join(' ');
    expect(caveats).toContain('illustrative values');
    expect(caveats).toContain('synthetic rehearsal entries');
    expect(caveats).toContain('runtime × flow estimates');
  });

  it('counts the days with no entry', () => {
    const runs = meteredRuns.filter((run) => run.date !== '2026-12-10' && run.date !== '2026-12-16');
    const caveats = evidenceCaveats(input({ runs }, measuredBlock)).join(' ');
    expect(caveats).toContain('2 days have no entry');
  });

  it('says when only one voice has been heard', () => {
    const caveats = evidenceCaveats(input({ voices: bothVoices.slice(0, 1) })).join(' ');
    expect(caveats).toContain('have not both been asked');
  });

  it('says when the reduction was held', () => {
    const caveats = evidenceCaveats(input({}, { ...BLOCK_A, drainage: 'unknown' })).join(' ');
    expect(caveats).toContain('The reduction was held');
  });
});

describe('evidenceToJson', () => {
  it('writes a file that reads back with its caveats first', () => {
    const file = buildEvidence(input());
    const parsed = JSON.parse(evidenceToJson(file)) as typeof file;
    expect(parsed).toEqual(file);
    expect(Object.keys(parsed).slice(0, 3)).toEqual(['title', 'generatedAt', 'caveats']);
  });
});
