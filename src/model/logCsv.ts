import type { Block } from './block';
import { runVolume, type PumpRun } from './pumpLog';

/**
 * The pump log as CSV, for the dated evidence that goes into the submission.
 * Each row says whether its volume came from a meter or from runtime × flow,
 * whether the operator saw water reach every palm, and whether it is a
 * synthetic example.
 */
const COLUMNS = [
  'date',
  'block',
  'status',
  'planned_minutes',
  'actual_minutes',
  'litres',
  'volume_source',
  'note',
  'reached_every_palm',
  'logged_at',
  'synthetic',
] as const;

/** Quote where needed, and stop spreadsheets from running a note as a formula. */
export function csvCell(value: string | number | boolean | null): string {
  if (value === null) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function logToCsv(runs: readonly PumpRun[], block: Pick<Block, 'id' | 'name' | 'flowLpm'>): string {
  const rows = [...runs]
    .filter((run) => run.blockId === block.id)
    .sort((a, b) => a.date.localeCompare(b.date) || a.loggedAt.localeCompare(b.loggedAt))
    .map((run) => {
      const { litres, source } = runVolume(run, block.flowLpm);
      return [
        run.date,
        block.name,
        run.status,
        run.plannedMinutes,
        run.actualMinutes,
        litres,
        source,
        run.note,
        run.reachedAll === undefined ? null : run.reachedAll ? 'yes' : 'no',
        run.loggedAt,
        run.synthetic,
      ]
        .map(csvCell)
        .join(',');
    });

  return [COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}
