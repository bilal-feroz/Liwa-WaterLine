import type { PumpRun, RunStatus } from '../model/pumpLog';

/**
 * A synthetic pump log for rehearsing the demo. None of these runs happened.
 * Every entry is flagged synthetic and the interface labels it as such, so it
 * cannot be mistaken for the pilot's field evidence.
 */
type Example = [date: string, planned: number | null, actual: number, status: RunStatus, note?: string];

const EXAMPLES: Example[] = [
  // Baseline: the usual routine, before any plan
  ['2026-12-09', null, 50, 'logged'],
  ['2026-12-10', null, 52, 'logged'],
  ['2026-12-11', null, 50, 'logged'],
  ['2026-12-12', null, 48, 'logged'],
  ['2026-12-13', null, 50, 'logged'],
  // Trial: the reviewed 40-minute plan
  ['2026-12-14', 40, 40, 'as-planned'],
  ['2026-12-15', 40, 40, 'as-planned'],
  ['2026-12-16', 40, 45, 'changed', 'Stopped five minutes late.'],
  ['2026-12-17', 40, 40, 'as-planned'],
  ['2026-12-18', 40, 40, 'as-planned'],
];

export function exampleLog(blockId: string): PumpRun[] {
  return EXAMPLES.map(([date, plannedMinutes, actualMinutes, status, note = '']) => ({
    id: `example-${date}`,
    blockId,
    date,
    plannedMinutes,
    actualMinutes,
    status,
    meterLitres: null,
    note,
    loggedAt: `${date}T03:30:00.000Z`,
    synthetic: true,
  }));
}
