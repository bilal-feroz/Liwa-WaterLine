import type { Block } from './block';
import {
  comparePeriods,
  summarisePeriod,
  type Period,
  type PeriodSummary,
  type PumpRun,
} from './pumpLog';
import type { CheckId, Review, ReviewDecision } from './review';
import { summariseVoices, type VoiceNote } from './voices';
import type { WeeklyPlan } from './weeklyPlan';

/**
 * The field evidence as one file a judge can open: the block record, the
 * plan that was issued, both periods with their totals, the signed
 * difference, the log behind it and what the owner and operator said.
 *
 * The caveats travel inside the file, so a number cannot be lifted out of it
 * without the conditions it was measured under.
 */
export interface EvidenceInput {
  block: Block;
  plan: WeeklyPlan;
  review: Review;
  runs: readonly PumpRun[];
  periods: { baseline: Period; trial: Period };
  voices: readonly VoiceNote[];
  /** ISO timestamp of the export. */
  generatedAt: string;
}

export type VolumeBasis = 'meter' | 'runtime-x-flow-estimate' | 'no-entries';

export interface EvidencePeriod {
  label: string;
  start: string;
  end: string;
  calendarDays: number;
  runs: number;
  noRunDays: string[];
  missingDays: string[];
  complete: boolean;
  totalMinutes: number;
  totalLitres: number;
  litresPerPalmPerDay: number;
  volumeBasis: VolumeBasis;
  synthetic: boolean;
}

export interface EvidenceFile {
  title: string;
  generatedAt: string;
  caveats: string[];
  block: Block;
  plan: {
    weekStart: string;
    weekEnd: string;
    cropCoefficient: number;
    allowance: number;
    computedMinutes: number;
    issuedMinutes: number;
    usualMinutes: number;
    decision: ReviewDecision;
    heldFor: CheckId[];
    advisory: CheckId[];
    litresPerRun: number;
    litresPerPalmPerRun: number;
  };
  comparison: {
    comparable: boolean;
    baseline: EvidencePeriod;
    trial: EvidencePeriod;
    /** trial − baseline. Null unless both periods are complete. */
    differenceLitresPerPalmPerDay: number | null;
    percentChange: number | null;
  };
  runs: PumpRun[];
  voices: {
    bothHeard: boolean;
    changesPrompted: number;
    notes: VoiceNote[];
  };
}

const round = (value: number, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

function describePeriod(summary: PeriodSummary): EvidencePeriod {
  const logged = summary.calendarDays - summary.missingDays.length;
  const volumeBasis: VolumeBasis =
    logged === 0 ? 'no-entries' : summary.estimated ? 'runtime-x-flow-estimate' : 'meter';

  return {
    label: summary.period.label,
    start: summary.period.start,
    end: summary.period.end,
    calendarDays: summary.calendarDays,
    runs: summary.runs,
    noRunDays: summary.noRunDays,
    missingDays: summary.missingDays,
    complete: summary.complete,
    totalMinutes: round(summary.totalMinutes),
    totalLitres: round(summary.totalLitres),
    litresPerPalmPerDay: round(summary.litresPerPalmPerDay),
    volumeBasis,
    synthetic: summary.synthetic,
  };
}

const STANDING_CAVEAT =
  'A short before/after comparison has limited causal power. Report weather demand, rain, valve changes, leaks and missing days alongside it. Water reduction remains unverified.';

/** What a reader must know before quoting any figure from the file. */
export function evidenceCaveats(input: Omit<EvidenceInput, 'generatedAt'>): string[] {
  const { block, runs, periods, voices, review } = input;
  const baseline = summarisePeriod(runs, periods.baseline, block);
  const trial = summarisePeriod(runs, periods.trial, block);
  const caveats: string[] = [];

  if (block.synthetic) {
    caveats.push('The block record uses illustrative values, not measurements from a pilot block.');
  }
  if (baseline.synthetic || trial.synthetic) {
    caveats.push('The pump log includes synthetic rehearsal entries. This is a labelled simulation, not a field result.');
  }
  if (!baseline.complete || !trial.complete) {
    const missing = baseline.missingDays.length + trial.missingDays.length;
    caveats.push(
      `${missing} ${missing === 1 ? 'day has' : 'days have'} no entry, so the two periods are not compared.`,
    );
  }
  if (baseline.estimated || trial.estimated) {
    caveats.push('Some volumes are runtime × flow estimates rather than meter readings.');
  }
  if (block.flowSource === 'estimate') {
    caveats.push('The block’s flow is itself an estimate. Measure it under the usual valve settings.');
  }
  if (review.decision === 'hold') {
    caveats.push('The reduction was held: conditions that make a cut safe were not known.');
  }
  if (!summariseVoices(voices).bothHeard) {
    caveats.push('The owner and the operator have not both been asked about the message.');
  }
  caveats.push(STANDING_CAVEAT);
  return caveats;
}

export function buildEvidence(input: EvidenceInput): EvidenceFile {
  const { block, plan, review, runs, periods, voices, generatedAt } = input;
  const comparison = comparePeriods(
    summarisePeriod(runs, periods.baseline, block),
    summarisePeriod(runs, periods.trial, block),
  );
  const voiceSummary = summariseVoices(voices);

  return {
    title: 'Liwa Waterline field evidence',
    generatedAt,
    caveats: evidenceCaveats(input),
    block,
    plan: {
      weekStart: plan.startDate,
      weekEnd: plan.endDate,
      cropCoefficient: round(plan.kc, 4),
      allowance: plan.allowance,
      computedMinutes: review.plannedMinutes,
      issuedMinutes: review.minutes,
      usualMinutes: review.usualMinutes,
      decision: review.decision,
      heldFor: review.decision === 'hold' ? review.blocking : [],
      advisory: review.advisory,
      litresPerRun: round(plan.litresPerRun),
      litresPerPalmPerRun: round(plan.litresPerPalmPerRun),
    },
    comparison: {
      comparable: comparison.comparable,
      baseline: describePeriod(comparison.baseline),
      trial: describePeriod(comparison.trial),
      differenceLitresPerPalmPerDay: comparison.comparable
        ? round(comparison.differenceLitresPerPalmPerDay)
        : null,
      percentChange:
        comparison.comparable && comparison.percentChange !== null
          ? round(comparison.percentChange, 1)
          : null,
    },
    runs: runs
      .filter((run) => run.blockId === block.id)
      .sort((a, b) => a.date.localeCompare(b.date) || a.loggedAt.localeCompare(b.loggedAt)),
    voices: {
      bothHeard: voiceSummary.bothHeard,
      changesPrompted: voiceSummary.changes,
      notes: [...voices].sort((a, b) => a.date.localeCompare(b.date)),
    },
  };
}

export function evidenceToJson(file: EvidenceFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}
