import { LANGS, type Lang } from '../i18n/lang';
import type { Block, CoverSource, Drainage, FlowSource } from '../model/block';
import { parseIsoDate } from '../model/dates';
import { inRange, isWholeNumber, LIMITS } from '../model/limits';
import type { Period, PumpRun, RunStatus } from '../model/pumpLog';
import { VOICE_ROLES, type VoiceNote } from '../model/voices';
import type { DailyWeather } from '../model/weeklyPlan';
import type { AppState } from './appState';

/**
 * The part of the app state that describes the farm rather than the stage:
 * the block record, the week's ET0, the message language, the pump log, the
 * two comparison periods and the feedback notes. This is what is kept
 * between visits.
 */
export type SavedRecord = Pick<
  AppState,
  'block' | 'weather' | 'lang' | 'runs' | 'periods' | 'voices'
>;

export const SAVED_KEYS = ['block', 'weather', 'lang', 'runs', 'periods', 'voices'] as const;

export const SAVE_VERSION = 1;

const FLOW_SOURCES: readonly FlowSource[] = ['meter', 'timed-fill', 'estimate'];
const COVER_SOURCES: readonly CoverSource[] = ['field-sample', 'high-res-imagery', 'sentinel-2-cue'];
const DRAINAGE: readonly Drainage[] = ['free', 'slow', 'unknown'];
const RUN_STATUSES: readonly RunStatus[] = ['logged', 'as-planned', 'changed', 'missed'];

/** A run can be at most a full day of pumping. */
const RUN_MINUTES = { min: 0, max: 1440 };
const RUN_LITRES = { min: 0, max: 10_000_000 };
const MAX_RUNS = 5000;
const MAX_VOICES = 500;
const DAYS_IN_PLAN = 7;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown, maxLength: number): value is string =>
  typeof value === 'string' && value.length <= maxLength;

const isName = (value: unknown, maxLength: number): value is string =>
  isText(value, maxLength) && value.trim().length > 0;

function oneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    parseIsoDate(value);
    return true;
  } catch {
    return false;
  }
}

const nullable = <T>(value: unknown, check: (value: unknown) => value is T): value is T | null =>
  value === null || check(value);

function readLocalName(value: unknown): Block['localName'] | undefined {
  if (!isObject(value)) return undefined;
  const names: Partial<Record<Lang, string>> = {};
  for (const { code } of LANGS) {
    const name = value[code];
    if (isName(name, 60)) names[code] = name;
  }
  return names;
}

/** A block record, or null if any field would mislead the irrigation model. */
export function readBlock(value: unknown): Block | null {
  if (!isObject(value)) return null;
  const v = value;

  const ok =
    isName(v.id, 60) &&
    isText(v.name, 40) &&
    isWholeNumber(v.palms, LIMITS.palms) &&
    inRange(v.rowSpacingM, LIMITS.spacingM) &&
    inRange(v.palmSpacingM, LIMITS.spacingM) &&
    inRange(v.flowLpm, LIMITS.flowLpm) &&
    oneOf(v.flowSource, FLOW_SOURCES) &&
    nullable(v.flowCheckedOn, isIsoDate) &&
    inRange(v.groundCover, LIMITS.groundCover) &&
    oneOf(v.coverSource, COVER_SOURCES) &&
    isWholeNumber(v.usualMinutes, LIMITS.usualMinutes) &&
    isWholeNumber(v.runsPerDay, LIMITS.runsPerDay) &&
    nullable(v.wellEcDsM, (x): x is number => inRange(x, LIMITS.wellEcDsM)) &&
    nullable(v.soilEceDsM, (x): x is number => inRange(x, LIMITS.soilEceDsM)) &&
    oneOf(v.drainage, DRAINAGE) &&
    typeof v.synthetic === 'boolean';
  if (!ok) return null;

  const block: Block = {
    id: v.id as string,
    name: v.name as string,
    palms: v.palms as number,
    rowSpacingM: v.rowSpacingM as number,
    palmSpacingM: v.palmSpacingM as number,
    flowLpm: v.flowLpm as number,
    flowSource: v.flowSource as FlowSource,
    flowCheckedOn: v.flowCheckedOn as string | null,
    groundCover: v.groundCover as number,
    coverSource: v.coverSource as CoverSource,
    usualMinutes: v.usualMinutes as number,
    runsPerDay: v.runsPerDay as number,
    wellEcDsM: v.wellEcDsM as number | null,
    soilEceDsM: v.soilEceDsM as number | null,
    drainage: v.drainage as Drainage,
    synthetic: v.synthetic as boolean,
  };
  const localName = readLocalName(v.localName);
  if (localName) block.localName = localName;
  return block;
}

/** Seven consecutive days of ET0, or null. */
export function readWeather(value: unknown): DailyWeather[] | null {
  if (!Array.isArray(value) || value.length !== DAYS_IN_PLAN) return null;
  const days: DailyWeather[] = [];
  for (const item of value) {
    if (!isObject(item) || !isIsoDate(item.date) || !inRange(item.et0Mm, LIMITS.et0Mm)) return null;
    const previous = days[days.length - 1];
    if (previous && parseIsoDate(item.date) - parseIsoDate(previous.date) !== 86_400_000) return null;
    days.push({ date: item.date, et0Mm: item.et0Mm });
  }
  return days;
}

export function readRun(value: unknown): PumpRun | null {
  if (!isObject(value)) return null;
  const v = value;

  const ok =
    isName(v.id, 80) &&
    isName(v.blockId, 60) &&
    isIsoDate(v.date) &&
    nullable(v.plannedMinutes, (x): x is number => inRange(x, RUN_MINUTES)) &&
    inRange(v.actualMinutes, RUN_MINUTES) &&
    oneOf(v.status, RUN_STATUSES) &&
    nullable(v.meterLitres, (x): x is number => inRange(x, RUN_LITRES)) &&
    isText(v.note, 500) &&
    isText(v.loggedAt, 40) &&
    typeof v.synthetic === 'boolean' &&
    (v.reachedAll === undefined || typeof v.reachedAll === 'boolean');
  if (!ok) return null;

  const run: PumpRun = {
    id: v.id as string,
    blockId: v.blockId as string,
    date: v.date as string,
    plannedMinutes: v.plannedMinutes as number | null,
    actualMinutes: v.actualMinutes as number,
    status: v.status as RunStatus,
    meterLitres: v.meterLitres as number | null,
    note: v.note as string,
    loggedAt: v.loggedAt as string,
    synthetic: v.synthetic as boolean,
  };
  if (typeof v.reachedAll === 'boolean') run.reachedAll = v.reachedAll;
  return run;
}

/** Every entry that still reads as a run. A damaged entry is dropped, not guessed at. */
export function readRuns(value: unknown): PumpRun[] | null {
  if (!Array.isArray(value)) return null;
  const seen = new Set<string>();
  const runs: PumpRun[] = [];
  for (const item of value.slice(0, MAX_RUNS)) {
    const run = readRun(item);
    if (!run || seen.has(run.id)) continue;
    seen.add(run.id);
    runs.push(run);
  }
  return runs;
}

function readPeriod(value: unknown): Period | null {
  if (!isObject(value)) return null;
  const { id, label, start, end } = value;
  if (!isName(id, 40) || !isName(label, 60) || !isIsoDate(start) || !isIsoDate(end)) return null;
  if (end < start) return null;
  return { id, label, start, end };
}

export function readPeriods(value: unknown): SavedRecord['periods'] | null {
  if (!isObject(value)) return null;
  const baseline = readPeriod(value.baseline);
  const trial = readPeriod(value.trial);
  return baseline && trial ? { baseline, trial } : null;
}

export function readVoice(value: unknown): VoiceNote | null {
  if (!isObject(value)) return null;
  const { id, role, date, answer, change } = value;
  if (!isName(id, 80) || !oneOf(role, VOICE_ROLES) || !isIsoDate(date)) return null;
  if (!isName(answer, 1000) || !isText(change, 500)) return null;
  return { id, role, date, answer, change };
}

export function readVoices(value: unknown): VoiceNote[] | null {
  if (!Array.isArray(value)) return null;
  const seen = new Set<string>();
  const notes: VoiceNote[] = [];
  for (const item of value.slice(0, MAX_VOICES)) {
    const note = readVoice(item);
    if (!note || seen.has(note.id)) continue;
    seen.add(note.id);
    notes.push(note);
  }
  return notes;
}

export function readLang(value: unknown): Lang | null {
  const codes = LANGS.map((lang) => lang.code);
  return oneOf(value, codes) ? value : null;
}

/** What goes into storage. */
export function serialiseRecord(state: SavedRecord): string {
  return JSON.stringify({
    version: SAVE_VERSION,
    block: state.block,
    weather: state.weather,
    lang: state.lang,
    runs: state.runs,
    periods: state.periods,
    voices: state.voices,
  });
}

/**
 * Read a saved record back. Each part is checked on its own: a part that does
 * not pass is left out, and the app keeps its default for it.
 */
export function parseRecord(raw: string | null | undefined): Partial<SavedRecord> {
  if (!raw) return {};

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isObject(data) || data.version !== SAVE_VERSION) return {};

  const record: Partial<SavedRecord> = {};
  const block = readBlock(data.block);
  if (block) record.block = block;
  const weather = readWeather(data.weather);
  if (weather) record.weather = weather;
  const lang = readLang(data.lang);
  if (lang) record.lang = lang;
  const runs = readRuns(data.runs);
  if (runs) record.runs = runs;
  const periods = readPeriods(data.periods);
  if (periods) record.periods = periods;
  const voices = readVoices(data.voices);
  if (voices) record.voices = voices;
  return record;
}
