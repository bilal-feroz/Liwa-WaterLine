/**
 * One pump run, played back on the stage.
 *
 * The clock is kept outside the app store on purpose: the scene reads it every
 * frame, while the page only needs to hear about whole minutes. Water is
 * counted from the moment it reaches the last palm, the way a meter at the
 * far end of the line would count it.
 */
export type RunPhase = 'idle' | 'priming' | 'running' | 'done';

export interface RunState {
  phase: RunPhase;
  /** Runtime this run plays, minutes. */
  target: number;
  /** Simulated minutes of water so far. */
  minute: number;
  /** 0 to 1 while water travels from the pump to the far end of the pipes. */
  prime: number;
}

/** What the page shows: the same run, in whole minutes. */
export interface RunSnapshot {
  phase: RunPhase;
  target: number;
  minute: number;
}

/** Real seconds for the pipes to fill before the count starts. */
export const PRIME_SECONDS = 1.8;
/** Simulated minutes per real second. A 50 minute run plays in about 12 s. */
export const MINUTES_PER_SECOND = 4;

export const IDLE: RunState = { phase: 'idle', target: 0, minute: 0, prime: 0 };

/** True from the moment the pump is started until it stops. */
export function isPumping(run: { phase: RunPhase }): boolean {
  return run.phase === 'priming' || run.phase === 'running';
}

export function beginRun(target: number): RunState {
  if (!(target > 0)) return IDLE;
  return { phase: 'priming', target, minute: 0, prime: 0 };
}

/** The run after `seconds` of real time. Pure, so it can be tested without a screen. */
export function advanceRun(state: RunState, seconds: number): RunState {
  if (seconds <= 0) return state;

  if (state.phase === 'priming') {
    const prime = state.prime + seconds / PRIME_SECONDS;
    if (prime < 1) return { ...state, prime };
    // Time left over after the pipes filled already counts as pumping.
    const spare = (prime - 1) * PRIME_SECONDS;
    return advanceRun({ ...state, phase: 'running', prime: 1 }, spare);
  }

  if (state.phase === 'running') {
    const minute = state.minute + seconds * MINUTES_PER_SECOND;
    if (minute < state.target) return { ...state, minute };
    return { ...state, phase: 'done', minute: state.target };
  }

  return state;
}

/**
 * Stop the pump where it is. The run ends on the last whole minute, because
 * that is what the operator would read off the timer.
 */
export function haltRun(state: RunState): RunState {
  if (state.phase === 'priming') return IDLE;
  if (state.phase !== 'running') return state;
  const minute = Math.floor(state.minute);
  if (minute <= 0) return IDLE;
  return { ...state, phase: 'done', minute, target: minute };
}

const toSnapshot = (state: RunState): RunSnapshot => ({
  phase: state.phase,
  target: state.target,
  minute: Math.floor(state.minute),
});

let current: RunState = IDLE;
let snapshot: RunSnapshot = toSnapshot(IDLE);
const listeners = new Set<(run: RunSnapshot, previous: RunSnapshot) => void>();

let frame = 0;
let lastTick = 0;

const canAnimate = () => typeof requestAnimationFrame === 'function';

function commit(next: RunState): void {
  current = next;
  const previous = snapshot;
  const seen = toSnapshot(next);
  if (seen.phase === previous.phase && seen.target === previous.target && seen.minute === previous.minute) {
    return;
  }
  snapshot = seen;
  for (const listener of listeners) listener(seen, previous);
}

function loop(now: number): void {
  // A tab left in the background must not come back with one giant step.
  const seconds = Math.min((now - lastTick) / 1000, 0.1);
  lastTick = now;
  commit(advanceRun(current, seconds));
  frame = isPumping(current) ? requestAnimationFrame(loop) : 0;
}

function drive(): void {
  if (!canAnimate() || frame !== 0 || !isPumping(current)) return;
  lastTick = performance.now();
  frame = requestAnimationFrame(loop);
}

/** The run as it is this instant. Read by the scene every frame. */
export function runState(): RunState {
  return current;
}

/** The run in whole minutes. Stable between changes, so React can subscribe to it. */
export function runSnapshot(): RunSnapshot {
  return snapshot;
}

export function subscribeRun(listener: (run: RunSnapshot, previous: RunSnapshot) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function startRun(target: number): void {
  commit(beginRun(target));
  drive();
}

/** Stop where it is and keep what was pumped. Returns the minute it stopped on. */
export function stopRun(): number {
  commit(haltRun(current));
  return current.phase === 'done' ? current.minute : 0;
}

/** Forget the run altogether, for when the dial or the block changes under it. */
export function cancelRun(): void {
  commit(IDLE);
}

/** Move the run forward by hand, for tests and anything that keeps its own time. */
export function tickRun(seconds: number): void {
  commit(advanceRun(current, seconds));
}
