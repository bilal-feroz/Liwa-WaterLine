import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { exampleLog } from '../data/exampleLog';
import { BASELINE_PERIOD, TRIAL_PERIOD } from '../data/periods';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import { initialState } from './appState';
import {
  parseRecord,
  readBlock,
  readLang,
  readPeriods,
  readRun,
  readRuns,
  readVoices,
  readWeather,
  SAVE_VERSION,
  serialiseRecord,
} from './savedRecord';

const roundTrip = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

describe('readBlock', () => {
  it('reads the example block back unchanged', () => {
    expect(readBlock(roundTrip(BLOCK_A))).toEqual(BLOCK_A);
  });

  it('keeps a missing well reading as missing', () => {
    const block = readBlock(roundTrip({ ...BLOCK_A, wellEcDsM: null }));
    expect(block?.wellEcDsM).toBeNull();
  });

  it.each([
    ['no palms', { palms: 0 }],
    ['a fraction of a palm', { palms: 20.5 }],
    ['zero flow', { flowLpm: 0 }],
    ['flow as text', { flowLpm: '60' }],
    ['cover above the accepted range', { groundCover: 1.4 }],
    ['cover too sparse for the Kc relation', { groundCover: 0.05 }],
    ['an unknown flow source', { flowSource: 'guess' }],
    ['an unknown drainage state', { drainage: 'fine' }],
    ['a flow check on an impossible date', { flowCheckedOn: '2026-02-31x' }],
    ['a missing synthetic flag', { synthetic: undefined }],
    ['no runs per day', { runsPerDay: 0 }],
  ])('rejects a block with %s', (_, patch) => {
    expect(readBlock(roundTrip({ ...BLOCK_A, ...patch }))).toBeNull();
  });

  it('rejects things that are not a block at all', () => {
    expect(readBlock(null)).toBeNull();
    expect(readBlock([])).toBeNull();
    expect(readBlock('Block A')).toBeNull();
  });

  it('drops local names it does not know', () => {
    const block = readBlock(roundTrip({ ...BLOCK_A, localName: { ar: 'القطاع أ', xx: 'Block', ur: 7 } }));
    expect(block?.localName).toEqual({ ar: 'القطاع أ' });
  });

  it('does not carry unknown fields into the record', () => {
    const block = readBlock(roundTrip({ ...BLOCK_A, owner: 'someone' }));
    expect(block).not.toHaveProperty('owner');
  });
});

describe('readWeather', () => {
  it('reads the example week back unchanged', () => {
    expect(readWeather(roundTrip(TRIAL_WEEK_WEATHER))).toEqual(TRIAL_WEEK_WEATHER);
  });

  it('rejects a week with a day missing', () => {
    expect(readWeather(roundTrip(TRIAL_WEEK_WEATHER.slice(0, 6)))).toBeNull();
  });

  it('rejects days that are not consecutive', () => {
    const week = TRIAL_WEEK_WEATHER.map((day, i) => (i === 3 ? { ...day, date: '2026-12-30' } : day));
    expect(readWeather(roundTrip(week))).toBeNull();
  });

  it('rejects ET0 outside the accepted range', () => {
    const week = TRIAL_WEEK_WEATHER.map((day, i) => (i === 0 ? { ...day, et0Mm: -1 } : day));
    expect(readWeather(roundTrip(week))).toBeNull();
  });
});

describe('readRun and readRuns', () => {
  const runs = exampleLog(BLOCK_A.id);

  it('reads the example log back unchanged', () => {
    expect(readRuns(roundTrip(runs))).toEqual(runs);
  });

  it('rejects a run with negative minutes', () => {
    expect(readRun(roundTrip({ ...runs[0], actualMinutes: -5 }))).toBeNull();
  });

  it('keeps the answer about every palm, and reads older runs without it', () => {
    const asked = { ...runs[0], reachedAll: false };
    expect(readRun(roundTrip(asked))).toEqual(asked);
    expect(readRun(roundTrip(runs[0]))).not.toHaveProperty('reachedAll');
    expect(readRun(roundTrip({ ...runs[0], reachedAll: 'no' }))).toBeNull();
  });

  it('rejects a run with an unknown status', () => {
    expect(readRun(roundTrip({ ...runs[0], status: 'done' }))).toBeNull();
  });

  it('keeps the synthetic flag on example entries', () => {
    expect(readRuns(roundTrip(runs))?.every((run) => run.synthetic)).toBe(true);
  });

  it('drops a damaged entry and keeps the rest', () => {
    const damaged = [runs[0], { ...runs[1], date: 'yesterday' }, runs[2]];
    expect(readRuns(roundTrip(damaged))).toEqual([runs[0], runs[2]]);
  });

  it('drops a repeated id', () => {
    expect(readRuns(roundTrip([runs[0], runs[0]]))).toEqual([runs[0]]);
  });

  it('rejects a log that is not a list', () => {
    expect(readRuns({ 0: runs[0] })).toBeNull();
  });
});

describe('readPeriods', () => {
  const periods = { baseline: BASELINE_PERIOD, trial: TRIAL_PERIOD };

  it('reads the protocol periods back unchanged', () => {
    expect(readPeriods(roundTrip(periods))).toEqual(periods);
  });

  it('rejects a period that ends before it starts', () => {
    const backwards = { ...periods, trial: { ...TRIAL_PERIOD, end: '2026-12-01' } };
    expect(readPeriods(roundTrip(backwards))).toBeNull();
  });

  it('rejects a pair with one period missing', () => {
    expect(readPeriods(roundTrip({ baseline: BASELINE_PERIOD }))).toBeNull();
  });
});

describe('readVoices', () => {
  const notes = [
    { id: 'v1', role: 'owner', date: '2026-12-14', answer: 'Yes, for this week.', change: '' },
    {
      id: 'v2',
      role: 'operator',
      date: '2026-12-14',
      answer: 'Block A, forty minutes.',
      change: 'Put the minutes first.',
    },
  ];

  it('reads feedback notes back unchanged', () => {
    expect(readVoices(roundTrip(notes))).toEqual(notes);
  });

  it('drops a note from an unknown role', () => {
    expect(readVoices(roundTrip([notes[0], { ...notes[1], role: 'judge' }]))).toEqual([notes[0]]);
  });

  it('drops a note with no answer', () => {
    expect(readVoices(roundTrip([{ ...notes[0], answer: '  ' }]))).toEqual([]);
  });

  it('does not carry a name into the record', () => {
    const [note] = readVoices(roundTrip([{ ...notes[0], name: 'someone' }])) ?? [];
    expect(note).not.toHaveProperty('name');
  });
});

describe('readLang', () => {
  it('accepts the three message languages only', () => {
    expect(readLang('ar')).toBe('ar');
    expect(readLang('ur')).toBe('ur');
    expect(readLang('fr')).toBeNull();
    expect(readLang(undefined)).toBeNull();
  });
});

describe('parseRecord', () => {
  const state = { ...initialState(), lang: 'ur' as const, runs: exampleLog(BLOCK_A.id) };

  it('round-trips the saved parts of the state', () => {
    const record = parseRecord(serialiseRecord(state));
    expect(record).toEqual({
      block: state.block,
      weather: state.weather,
      lang: 'ur',
      runs: state.runs,
      periods: state.periods,
      voices: state.voices,
    });
  });

  it('does not save the stage: dial, camera or reveal', () => {
    const saved = JSON.parse(serialiseRecord(state)) as Record<string, unknown>;
    expect(Object.keys(saved).sort()).toEqual(['block', 'lang', 'periods', 'runs', 'version', 'voices', 'weather']);
  });

  it('returns nothing for an empty or unreadable save', () => {
    expect(parseRecord(null)).toEqual({});
    expect(parseRecord('')).toEqual({});
    expect(parseRecord('{not json')).toEqual({});
    expect(parseRecord('[]')).toEqual({});
  });

  it('ignores a save from another version', () => {
    const other = JSON.stringify({ ...JSON.parse(serialiseRecord(state)), version: SAVE_VERSION + 1 });
    expect(parseRecord(other)).toEqual({});
  });

  it('keeps the good parts when one part is damaged', () => {
    const saved = JSON.parse(serialiseRecord(state)) as Record<string, unknown>;
    saved.block = { ...BLOCK_A, flowLpm: 0 };
    const record = parseRecord(JSON.stringify(saved));
    expect(record.block).toBeUndefined();
    expect(record.runs).toEqual(state.runs);
    expect(record.lang).toBe('ur');
  });
});
