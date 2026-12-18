import type { Block } from './block';
import { eachDay } from './dates';

/**
 * The pump log: what actually happened at the valve.
 *
 * One entry per run, or one "missed" entry for a day with no run. A day with
 * no entry at all is unknown, which is different from a day logged as no run.
 *
 * 'logged' is a run recorded before any plan existed (the baseline routine).
 */
export type RunStatus = 'logged' | 'as-planned' | 'changed' | 'missed';

/** How a run's volume was established. Runtime × flow is an estimate. */
export type VolumeSource = 'meter' | 'runtime-x-flow';

export interface PumpRun {
  id: string;
  blockId: string;
  /** ISO date of the run. */
  date: string;
  /** Minutes in that week's message, or null before any plan existed. */
  plannedMinutes: number | null;
  /** Minutes the pump actually ran. Zero for a missed run. */
  actualMinutes: number;
  status: RunStatus;
  /** Litres from a meter reading for this run, when one was taken. */
  meterLitres: number | null;
  note: string;
  /** ISO timestamp of when the entry was made. */
  loggedAt: string;
  /** True for example entries that were not logged at a real pump. */
  synthetic: boolean;
  /**
   * The operator's answer to "Did the water reach every palm?", asked after
   * the run. Absent when nobody asked.
   */
  reachedAll?: boolean;
}

export interface RunVolume {
  litres: number;
  source: VolumeSource;
}

/** Prefer the meter. Otherwise estimate from runtime × the block's flow. */
export function runVolume(run: PumpRun, flowLpm: number): RunVolume {
  if (run.meterLitres !== null) return { litres: run.meterLitres, source: 'meter' };
  return { litres: run.actualMinutes * flowLpm, source: 'runtime-x-flow' };
}

export interface Period {
  id: string;
  label: string;
  /** ISO dates, both included. */
  start: string;
  end: string;
}

export interface PeriodSummary {
  period: Period;
  calendarDays: number;
  /** Runs where the pump actually ran. */
  runs: number;
  /** Days logged with no pumping. */
  noRunDays: string[];
  /** Days with no entry at all. */
  missingDays: string[];
  /** True when every calendar day has an entry. */
  complete: boolean;
  totalMinutes: number;
  totalLitres: number;
  /** True when any volume came from runtime × flow rather than a meter. */
  estimated: boolean;
  /** True when any entry is a synthetic example. */
  synthetic: boolean;
  /** Total litres ÷ palms ÷ calendar days. */
  litresPerPalmPerDay: number;
}

type BlockForLog = Pick<Block, 'id' | 'palms' | 'flowLpm'>;

export function summarisePeriod(
  runs: readonly PumpRun[],
  period: Period,
  block: BlockForLog,
): PeriodSummary {
  const days = eachDay(period.start, period.end);
  const inPeriod = runs.filter(
    (run) => run.blockId === block.id && run.date >= period.start && run.date <= period.end,
  );

  let totalMinutes = 0;
  let totalLitres = 0;
  let ran = 0;
  let estimated = false;
  const minutesByDay = new Map<string, number>();

  for (const run of inPeriod) {
    const { litres, source } = runVolume(run, block.flowLpm);
    totalMinutes += run.actualMinutes;
    totalLitres += litres;
    if (run.actualMinutes > 0) {
      ran += 1;
      if (source === 'runtime-x-flow') estimated = true;
    }
    minutesByDay.set(run.date, (minutesByDay.get(run.date) ?? 0) + run.actualMinutes);
  }

  const missingDays = days.filter((day) => !minutesByDay.has(day));
  const noRunDays = days.filter((day) => minutesByDay.get(day) === 0);

  return {
    period,
    calendarDays: days.length,
    runs: ran,
    noRunDays,
    missingDays,
    complete: missingDays.length === 0,
    totalMinutes,
    totalLitres,
    estimated,
    synthetic: inPeriod.some((run) => run.synthetic),
    litresPerPalmPerDay: totalLitres / block.palms / days.length,
  };
}

export interface PeriodComparison {
  baseline: PeriodSummary;
  trial: PeriodSummary;
  /** trial − baseline, L per palm per day. Negative means less water pumped. */
  differenceLitresPerPalmPerDay: number;
  /** Signed change relative to the baseline, or null when the baseline is zero. */
  percentChange: number | null;
  /** Only complete periods can be compared like with like. */
  comparable: boolean;
}

export function comparePeriods(baseline: PeriodSummary, trial: PeriodSummary): PeriodComparison {
  const difference = trial.litresPerPalmPerDay - baseline.litresPerPalmPerDay;
  return {
    baseline,
    trial,
    differenceLitresPerPalmPerDay: difference,
    percentChange:
      baseline.litresPerPalmPerDay > 0 ? (difference / baseline.litresPerPalmPerDay) * 100 : null,
    comparable: baseline.complete && trial.complete,
  };
}

/**
 * True when the newest run that asked "Did the water reach every palm?" was
 * answered no. A later yes clears it.
 */
export function dryPalmsReported(runs: readonly PumpRun[], blockId: string): boolean {
  const latest = sortRunsNewestFirst(runs).find(
    (run) => run.blockId === blockId && run.reachedAll !== undefined,
  );
  return latest?.reachedAll === false;
}

/** Newest first: by run date, then by when the entry was logged. */
export function sortRunsNewestFirst(runs: readonly PumpRun[]): PumpRun[] {
  return [...runs].sort(
    (a, b) => b.date.localeCompare(a.date) || b.loggedAt.localeCompare(a.loggedAt),
  );
}
