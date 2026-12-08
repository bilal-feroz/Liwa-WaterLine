import { lazy, Suspense, useEffect, useState } from 'react';
import { DialPanel } from '../components/DialPanel';
import { Readout } from '../components/Readout';
import { Receipt } from '../components/Receipt';
import { RoomPanel } from '../components/RoomPanel';
import { RunBar } from '../components/RunBar';
import { SceneBoundary } from '../components/SceneBoundary';
import { SceneHint } from '../components/SceneHint';
import { SceneLabels } from '../components/SceneLabels';
import { ShotBar } from '../components/ShotBar';
import { TankDiagram } from '../components/TankDiagram';
import { flatViewRequested, webglAvailable } from '../lib/webgl';
import { formatLitres } from '../model/format';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
import { subscribeRun } from '../state/runClock';
import { useRun } from '../state/useRun';
import './WaterlineView.css';

// three.js is the heavy part of the build, so it loads after the controls.
const WaterlineScene = lazy(() => import('../scene/WaterlineScene'));

function Prompt() {
  const { block, review } = useFarmRecord();
  const w = useWaterline();
  const planRevealed = useAppState((state) => state.planRevealed);
  const scenario = useAppState((state) => state.scenario);

  if (planRevealed && review.decision === 'hold') {
    return (
      <>
        <p className="label stage__label--hold">Second scenario</p>
        <h1>Well reading missing. Hold reduction.</h1>
        <p className="stage__sub">
          Check salinity and drainage before any cut. {block.name} keeps its usual{' '}
          {review.minutes} minutes.
        </p>
      </>
    );
  }

  if (planRevealed) {
    return (
      <>
        <p className="label">Stage view / fixed 1 m² footprint</p>
        <h1>The farm plan stops at {review.minutes} minutes.</h1>
        <p className="stage__sub">
          {w.slabLitres > 0
            ? `Tap the slab: ${formatLitres(w.slabLitres)} between the usual run and the dial.`
            : 'The dial matches the usual run, so there is no slab.'}
        </p>
      </>
    );
  }

  return (
    <>
      <p className="label">
        {scenario === 'measured' ? 'Stage view / fixed 1 m² footprint' : 'Second scenario / well reading missing'}
      </p>
      <h1>
        {block.name} usually runs for {block.usualMinutes} minutes. Where would you stop it?
      </h1>
      <p className="stage__sub">Turn the dial, or run the pump and stop it where you would.</p>
    </>
  );
}

function returnToScene() {
  if (window.scrollY === 0) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

/**
 * On a phone the controls sit below the scene. Revealing the plan or starting
 * the pump from there brings the scene back into view so the water is seen.
 */
function useReturnToScene() {
  const planRevealed = useAppState((state) => state.planRevealed);

  useEffect(() => {
    if (planRevealed) returnToScene();
  }, [planRevealed]);

  useEffect(
    () =>
      subscribeRun((run, previous) => {
        if (run.phase === 'priming' && previous.phase !== 'priming') returnToScene();
      }),
    [],
  );
}

/** Holds the run bar. Takes no room on the page until there is a run to read. */
function RunSlot() {
  const idle = useRun().phase === 'idle';
  return (
    <div className={`stage__run${idle ? ' is-empty' : ''}`}>
      <RunBar />
    </div>
  );
}

export function WaterlineView() {
  useReturnToScene();
  // Decided once: a device does not gain a graphics card mid-demo.
  const [flat, setFlat] = useState(() => flatViewRequested() || !webglAvailable());

  return (
    <main className="stage">
      <div className="stage__scene">
        {flat ? (
          <TankDiagram />
        ) : (
          <SceneBoundary fallback={<TankDiagram />} onFail={() => setFlat(true)}>
            <Suspense fallback={<p className="stage__loading label">Loading the grove</p>}>
              <WaterlineScene />
            </Suspense>
            <SceneLabels />
            <SceneHint />
          </SceneBoundary>
        )}
      </div>

      <div className="stage__prompt" aria-live="polite">
        <Prompt />
      </div>

      <div className="stage__dial">
        <DialPanel />
      </div>

      <RunSlot />

      {!flat && (
        <div className="stage__shots">
          <ShotBar />
        </div>
      )}

      <div className="stage__side">
        <div className="stage__readout">
          <Readout />
        </div>

        <div className="stage__room">
          <RoomPanel />
        </div>
      </div>

      <Receipt />
    </main>
  );
}
