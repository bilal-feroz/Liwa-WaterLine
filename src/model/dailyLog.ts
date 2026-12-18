import { eachDay } from './dates';
import { runVolume, type Period, type PumpRun } from './pumpLog';

/** One calendar day of the field protocol, as the daily chart draws it. */
export interface LoggedDay {
  date: string;
  period: 'baseline' | 'trial';
  /** Litres pumped that day, or null when the day has no entry at all. */
  litres: number | null;
  minutes: number;
  /** True when any of the day's volume came from runtime × flow. */
  estimated: boolean;
  /** True when the operator said the water did not reach every palm. */
  dryReported: boolean;
}

/**
 * Every day of both periods, in order, with the litres logged for the block.
 * A day with no entry stays null, so the chart can show the gap instead of a zero.
 */
export function loggedDays(
  runs: readonly PumpRun[],
  periods: { baseline: Period; trial: Period },
  block: { id: string; flowLpm: number },
): LoggedDay[] {
  const days: LoggedDay[] = [];
  for (const id of ['baseline', 'trial'] as const) {
    const period = periods[id];
    for (const date of eachDay(period.start, period.end)) {
      const onDay = runs.filter((run) => run.blockId === block.id && run.date === date);
      let litres = 0;
      let minutes = 0;
      let estimated = false;
      for (const run of onDay) {
        const volume = runVolume(run, block.flowLpm);
        litres += volume.litres;
        minutes += run.actualMinutes;
        if (run.actualMinutes > 0 && volume.source === 'runtime-x-flow') estimated = true;
      }
      days.push({
        date,
        period: id,
        litres: onDay.length === 0 ? null : litres,
        minutes,
        estimated,
        dryReported: onDay.some((run) => run.reachedAll === false),
      });
    }
  }
  return days;
}
