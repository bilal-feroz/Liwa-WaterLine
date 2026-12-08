import { exampleLog } from '../data/exampleLog';
import type { Lang } from '../i18n/lang';
import type { Block } from '../model/block';
import { todayIso } from '../model/dates';
import type { PumpRun, RunStatus } from '../model/pumpLog';
import type { VoiceNote, VoiceRole } from '../model/voices';
import { appStore, initialState, type CameraShot, type Scenario } from './appState';
import { forgetSavedRecord } from './persist';
import { dialMax } from './record';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/* The dial */

export function setDial(minutes: number): void {
  appStore.set((state) => ({
    dialMinutes: clamp(Math.round(minutes), 0, dialMax(state.block.usualMinutes)),
    // Touching the dial brings the tank into view.
    shot: 'tank',
  }));
}

export function startDrag(): void {
  appStore.set({ dragging: true, shot: 'tank' });
}

export function endDrag(): void {
  appStore.set({ dragging: false });
}

/* The room's guesses and the reveal */

export function lockGuess(): void {
  appStore.set((state) =>
    state.guesses.includes(state.dialMinutes)
      ? {}
      : { guesses: [...state.guesses, state.dialMinutes] },
  );
}

export function clearGuesses(): void {
  appStore.set({ guesses: [] });
}

export function setPlanRevealed(planRevealed: boolean): void {
  appStore.set({ planRevealed });
}

/** Reveal the plan and bring the dial to it, so the slab shows the advice. */
export function revealPlan(minutes: number): void {
  appStore.set({ planRevealed: true, dialMinutes: minutes, dragging: false, shot: 'tank' });
}

/* Stage */

export function setShot(shot: CameraShot): void {
  appStore.set({ shot });
}

export function setScenario(scenario: Scenario): void {
  appStore.set({ scenario });
}

export function setReceiptOpen(receiptOpen: boolean): void {
  appStore.set({ receiptOpen });
}

export function resetStage(): void {
  appStore.set((state) => ({
    dialMinutes: state.block.usualMinutes,
    dragging: false,
    planRevealed: false,
    guesses: [],
    scenario: 'measured',
    receiptOpen: false,
    shot: 'dunes',
  }));
}

/* The message */

export function setLang(lang: Lang): void {
  appStore.set({ lang });
}

/* The block record */

export function updateBlock(patch: Partial<Block>): void {
  appStore.set((state) => {
    const block = { ...state.block, ...patch };
    return {
      block,
      dialMinutes: clamp(state.dialMinutes, 0, dialMax(block.usualMinutes)),
    };
  });
}

export function setEt0(index: number, et0Mm: number): void {
  appStore.set((state) => ({
    weather: state.weather.map((day, i) => (i === index ? { ...day, et0Mm } : day)),
  }));
}

export function resetRecord(): void {
  const fresh = initialState();
  appStore.set({ block: fresh.block, weather: fresh.weather, dialMinutes: fresh.dialMinutes });
}

/** Back to the brief's example, with nothing left in this browser. */
export function forgetEverything(): void {
  appStore.set(initialState());
  forgetSavedRecord();
}

/* The pump log */

export interface NewRun {
  date?: string;
  plannedMinutes: number | null;
  actualMinutes: number;
  status: RunStatus;
  meterLitres?: number | null;
  note?: string;
}

function newId(prefix = 'run'): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function logRun(entry: NewRun): PumpRun {
  const now = new Date();
  const run: PumpRun = {
    id: newId(),
    blockId: appStore.get().block.id,
    date: entry.date ?? todayIso(now),
    plannedMinutes: entry.plannedMinutes,
    actualMinutes: entry.actualMinutes,
    status: entry.status,
    meterLitres: entry.meterLitres ?? null,
    note: entry.note?.trim() ?? '',
    loggedAt: now.toISOString(),
    synthetic: false,
  };
  appStore.set((state) => ({ runs: [...state.runs, run] }));
  return run;
}

export function removeRun(id: string): void {
  appStore.set((state) => ({ runs: state.runs.filter((run) => run.id !== id) }));
}

/** Add the synthetic rehearsal log, replacing any earlier copy of it. */
export function loadExampleLog(): void {
  appStore.set((state) => ({
    runs: [...state.runs.filter((run) => !run.synthetic), ...exampleLog(state.block.id)],
  }));
}

export function removeExampleLog(): void {
  appStore.set((state) => ({ runs: state.runs.filter((run) => !run.synthetic) }));
}

/** Move one end of a comparison period. Ignored if it would end before it starts. */
export function setPeriodDates(id: 'baseline' | 'trial', dates: { start?: string; end?: string }): void {
  appStore.set((state) => {
    const period = { ...state.periods[id], ...dates };
    if (!period.start || !period.end || period.end < period.start) return {};
    return { periods: { ...state.periods, [id]: period } };
  });
}

/* Two voices */

export interface NewVoiceNote {
  role: VoiceRole;
  answer: string;
  change?: string;
  date?: string;
}

/** Record an answer. Returns null when there is nothing to record. */
export function addVoiceNote(entry: NewVoiceNote): VoiceNote | null {
  const answer = entry.answer.trim();
  if (answer === '') return null;

  const note: VoiceNote = {
    id: newId('voice'),
    role: entry.role,
    date: entry.date ?? todayIso(),
    answer,
    change: entry.change?.trim() ?? '',
  };
  appStore.set((state) => ({ voices: [...state.voices, note] }));
  return note;
}

export function removeVoiceNote(id: string): void {
  appStore.set((state) => ({ voices: state.voices.filter((note) => note.id !== id) }));
}
