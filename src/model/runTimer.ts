import type { RunStatus } from './pumpLog';

/**
 * The operator's run timer. The phone keeps the start time, not a countdown,
 * so the stop time stays right after the screen sleeps or the page reloads.
 */
export interface RunTimer {
  /** Epoch milliseconds when the operator pressed Start. */
  startedAt: number;
  /** Minutes in this week's message. */
  minutes: number;
}

const MINUTE_MS = 60_000;

/** Milliseconds until the water should be closed. Never negative. */
export function remainingMs(timer: RunTimer, now: number): number {
  return Math.max(0, timer.startedAt + timer.minutes * MINUTE_MS - now);
}

/** Share of the run already done, 0 to 1. */
export function progress(timer: RunTimer, now: number): number {
  if (timer.minutes <= 0) return 1;
  return Math.min(1, Math.max(0, (now - timer.startedAt) / (timer.minutes * MINUTE_MS)));
}

/** "39:05": minutes and seconds left, rounded up so 0:00 means time is up. */
export function clock(ms: number): string {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Whole minutes the water ran, from Start to the moment the operator closed it. */
export function minutesRan(timer: RunTimer, closedAt: number): number {
  return Math.max(0, Math.round((closedAt - timer.startedAt) / MINUTE_MS));
}

/** How the run goes into the pump log. */
export function runStatus(plannedMinutes: number, actualMinutes: number): RunStatus {
  if (actualMinutes === 0) return 'missed';
  return actualMinutes === plannedMinutes ? 'as-planned' : 'changed';
}

/** A saved timer, or null if the value is not one. */
export function readTimer(value: unknown): RunTimer | null {
  if (typeof value !== 'object' || value === null) return null;
  const { startedAt, minutes } = value as Record<string, unknown>;
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt)) return null;
  if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1 || minutes > 600) return null;
  return { startedAt, minutes };
}
