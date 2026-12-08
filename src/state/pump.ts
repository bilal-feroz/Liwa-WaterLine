import { appStore, type CameraShot } from './appState';
import { isPumping, runSnapshot, startRun, stopRun, subscribeRun, type RunSnapshot } from './runClock';

/**
 * Running the pump from the stage. A run plays whatever is on the dial, and
 * stopping it early turns the dial back to the minute it stopped on: that is
 * how the room can answer "where would you stop it?" by watching the water
 * instead of reading a number.
 */

/** Share of a run spent over the block before the camera goes to the tank. */
export const BLOCK_SHARE = 0.4;

/**
 * Where the camera should go for this change in a run, or null to leave it.
 * Over the block while the pipes fill and the basins start, then to the tank
 * so the room watches the column reach its marks.
 */
export function shotForRun(run: RunSnapshot, previous: RunSnapshot): CameraShot | null {
  if (run.phase === 'done') return previous.phase === 'done' ? null : 'tank';
  if (run.phase !== 'running') return null;
  const turn = run.target * BLOCK_SHARE;
  const wasRunning = previous.phase === 'running';
  if (run.minute >= turn) return wasRunning && previous.minute >= turn ? null : 'tank';
  return wasRunning ? null : 'block';
}

/** True while the camera follows the water. Picking a shot by hand ends it. */
let following = false;

subscribeRun((run, previous) => {
  if (!following) return;
  const shot = shotForRun(run, previous);
  if (shot) appStore.set({ shot });
  if (!isPumping(run)) following = false;
});

/** Start the pump for what is on the dial. */
export function runPump(): void {
  const { dialMinutes, shot } = appStore.get();
  if (!(dialMinutes > 0)) return;
  following = true;
  // Started at the pump itself, the camera stays to watch it come up to speed.
  appStore.set({ dragging: false, receiptOpen: false, shot: shot === 'pump' ? 'pump' : 'block' });
  startRun(dialMinutes);
}

/** Stop the pump where it is. The dial takes the minute it stopped on. */
export function stopPump(): void {
  const minute = stopRun();
  if (minute > 0) appStore.set({ dialMinutes: minute, dragging: false });
}

export function togglePump(): void {
  if (isPumping(runSnapshot())) stopPump();
  else runPump();
}

/** The camera was moved by hand, so the run stops steering it. */
export function releaseCamera(): void {
  following = false;
}
