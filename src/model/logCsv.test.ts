import { describe, expect, it } from 'vitest';
import { exampleLog } from '../data/exampleLog';
import { csvCell, logToCsv } from './logCsv';
import type { PumpRun } from './pumpLog';

const block = { id: 'block-a', name: 'Block A', flowLpm: 60 };

const run = (overrides: Partial<PumpRun>): PumpRun => ({
  id: 'r1',
  blockId: 'block-a',
  date: '2026-12-14',
  plannedMinutes: 40,
  actualMinutes: 40,
  status: 'as-planned',
  meterLitres: null,
  note: '',
  loggedAt: '2026-12-14T03:30:00.000Z',
  synthetic: false,
  ...overrides,
});

describe('csvCell', () => {
  it('leaves plain values alone', () => {
    expect(csvCell('Block A')).toBe('Block A');
    expect(csvCell(40)).toBe('40');
    expect(csvCell(null)).toBe('');
  });

  it('quotes commas, quotes and line breaks', () => {
    expect(csvCell('late, then stopped')).toBe('"late, then stopped"');
    expect(csvCell('said "ok"')).toBe('"said ""ok"""');
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"');
  });

  it('defuses text a spreadsheet would run as a formula', () => {
    expect(csvCell('=SUM(A1:A9)')).toBe("'=SUM(A1:A9)");
    expect(csvCell('+971 call me')).toBe("'+971 call me");
  });

  it('does not alter negative numbers', () => {
    expect(csvCell(-5)).toBe('-5');
  });
});

describe('logToCsv', () => {
  it('writes a header and one row per run, oldest first', () => {
    const csv = logToCsv(
      [run({ id: 'b', date: '2026-12-15' }), run({ id: 'a', date: '2026-12-14' })],
      block,
    );
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[0]).toBe(
      'date,block,status,planned_minutes,actual_minutes,litres,volume_source,note,reached_every_palm,logged_at,synthetic',
    );
    expect(lines[1]).toBe('2026-12-14,Block A,as-planned,40,40,2400,runtime-x-flow,,,2026-12-14T03:30:00.000Z,false');
    expect(lines[2]?.startsWith('2026-12-15')).toBe(true);
  });

  it('marks meter volumes and baseline runs without a plan', () => {
    const csv = logToCsv([run({ plannedMinutes: null, status: 'logged', meterLitres: 2870 })], block);
    expect(csv).toContain('2026-12-14,Block A,logged,,40,2870,meter,');
  });

  it('keeps the synthetic flag on example entries', () => {
    const lines = logToCsv(exampleLog('block-a'), block).trimEnd().split('\r\n');
    expect(lines).toHaveLength(11);
    expect(lines.slice(1).every((line) => line.endsWith(',true'))).toBe(true);
  });

  it('says whether the water reached every palm, when the operator was asked', () => {
    const csv = logToCsv(
      [run({ id: 'a', reachedAll: true }), run({ id: 'b', date: '2026-12-15', reachedAll: false })],
      block,
    );
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[1]).toContain(',runtime-x-flow,,yes,');
    expect(lines[2]).toContain(',runtime-x-flow,,no,');
  });

  it('leaves out other blocks', () => {
    const csv = logToCsv([run({}), run({ id: 'x', blockId: 'block-b' })], block);
    expect(csv.trimEnd().split('\r\n')).toHaveLength(2);
  });
});
