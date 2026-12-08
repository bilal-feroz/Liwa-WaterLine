import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { isPumping, runSnapshot, runState, subscribeRun, type RunSnapshot, type RunState } from './runClock';

/** The run in whole minutes: a component re-renders once a minute of water, not once a frame. */
export function useRun(): RunSnapshot {
  return useSyncExternalStore(subscribeRun, runSnapshot, runSnapshot);
}

/**
 * Paints from the run on every animation frame while the pump is going, and
 * once after each render, without asking React to render again. For counters
 * and bars that have to move smoothly between whole minutes.
 */
export function useRunFrame(paint: (run: RunState) => void): void {
  const latest = useRef(paint);
  latest.current = paint;
  const pumping = isPumping(useRun());

  useLayoutEffect(() => {
    latest.current(runState());
  });

  useEffect(() => {
    if (!pumping) return;
    let frame = requestAnimationFrame(function tick() {
      latest.current(runState());
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [pumping]);
}
