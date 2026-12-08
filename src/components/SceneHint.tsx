import { useEffect, useState } from 'react';
import { useExplored } from '../state/explored';
import { useRun } from '../state/useRun';

/** Long enough for the camera to arrive and the headline to be read first. */
const SHOW_AFTER_MS = 4200;

/**
 * Says once that the scene can be handled. It waits for the camera to settle,
 * steps aside while a run is on the bar below it, and goes for good the first
 * time the view is turned or zoomed.
 */
export function SceneHint() {
  const explored = useExplored();
  const idle = useRun().phase === 'idle';
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (explored) return null;

  return (
    <p className={`scene-hint${ready && idle ? ' is-shown' : ''}`}>
      <span className="scene-hint__fine">
        <span>Drag to look around</span>
        <span>Scroll to zoom</span>
        <span>Point at a palm</span>
      </span>
      <span className="scene-hint__coarse">
        <span>Swipe to look around</span>
        <span>Pinch to zoom</span>
        <span>Tap a palm</span>
      </span>
    </p>
  );
}
