import { Canvas, useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { columnHeightM, runLitres } from '../model/volume';
import { tallyVotes, topGuesses } from '../remote/votes';
import { setReceiptOpen } from '../state/actions';
import { useAppState } from '../state/appState';
import { focusPalm } from '../state/palmFocus';
import { togglePump } from '../state/pump';
import { dialMax, useFarmRecord, useWaterline } from '../state/record';
import { GOLDEN_HOUR } from './atmosphere';
import { Birds } from './Birds';
import { CameraRig } from './CameraRig';
import { Farmstead } from './Farmstead';
import { prefersReducedMotion, sceneTime, sceneWind } from './clock';
import { Dust } from './Dust';
import { Irrigation } from './Irrigation';
import { farmLayout } from './layout';
import { Lights } from './Lights';
import { PalmFocus } from './PalmFocus';
import { Palms } from './Palms';
import { PumpStation } from './PumpStation';
import { ScaleFigure } from './ScaleFigure';
import { Shrubs } from './Shrubs';
import { Sky } from './Sky';
import { Tank } from './Tank';
import { Terrain } from './Terrain';

/** A hall of phones would otherwise fill the glass with lines. */
const MAX_VOTE_LINES = 8;
/** The spout hangs this far above the tallest column the dial can ask for, metres. */
const SPOUT_CLEARANCE_M = 0.55;

/** Moves the shared clock that every shader in the scene reads. */
function SceneClock() {
  useFrame((_, delta) => {
    // A tab left in the background must not come back with one giant step.
    sceneTime.value += Math.min(delta, 0.1);
    sceneWind.value = prefersReducedMotion() ? 0.2 : 1;
  });
  return null;
}

/**
 * The 3D exhibit. Everything in it is drawn from the same block record that
 * drives the dial, the receipt and the weekly message.
 */
export default function WaterlineScene() {
  const { block, review } = useFarmRecord();
  const waterline = useWaterline();
  const dragging = useAppState((state) => state.dragging);
  const planRevealed = useAppState((state) => state.planRevealed);
  const guesses = useAppState((state) => state.guesses);
  const votes = useAppState((state) => state.room.votes);
  const shot = useAppState((state) => state.shot);

  // Rebuilt only when a field that shapes the orchard changes.
  const { palms, rowSpacingM, palmSpacingM, groundCover } = block;
  const layout = useMemo(
    () => farmLayout({ palms, rowSpacingM, palmSpacingM, groundCover }),
    [palms, rowSpacingM, palmSpacingM, groundCover],
  );

  const heightFor = (minutes: number) => columnHeightM(runLitres(minutes, block.flowLpm));
  const hold = review.decision === 'hold';
  const atmosphere = GOLDEN_HOUR;
  // Guesses locked on the stage, plus the runtimes most phones agree on.
  const guessHeights = useMemo(() => {
    const minutes = new Set([...guesses, ...topGuesses(tallyVotes(votes), MAX_VOTE_LINES)]);
    return [...minutes].map((m) => columnHeightM(runLitres(m, block.flowLpm)));
  }, [guesses, votes, block.flowLpm]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 36, near: 0.1, far: 1600 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = atmosphere.exposure;
      }}
      // A tap on open ground lets go of the palm that was picked.
      onPointerMissed={() => focusPalm(null)}
      aria-label="3D view of the date farm with the water tank"
      role="img"
    >
      <SceneClock />
      <Sky atmosphere={atmosphere} />
      <Lights layout={layout} atmosphere={atmosphere} />
      <Terrain layout={layout} />
      <Shrubs layout={layout} />
      <Farmstead layout={layout} />
      <Palms layout={layout} atmosphere={atmosphere} />
      <PalmFocus layout={layout} />
      <Birds layout={layout} />
      <Dust atmosphere={atmosphere} />
      <Irrigation
        layout={layout}
        atmosphere={atmosphere}
        flowLpm={block.flowLpm}
        palms={block.palms}
        usualMinutes={block.usualMinutes}
        fullMinutes={dialMax(block.usualMinutes)}
        planMinutes={planRevealed ? review.minutes : null}
        hold={hold}
      />
      <PumpStation position={layout.pump} onToggle={togglePump} />
      <ScaleFigure position={layout.figure} />
      <Tank
        position={layout.tank}
        waterline={waterline}
        flowLpm={block.flowLpm}
        spoutHeightM={heightFor(dialMax(block.usualMinutes)) + SPOUT_CLEARANCE_M}
        dragging={dragging}
        planHeightM={planRevealed ? heightFor(review.minutes) : null}
        hold={hold}
        guessHeightsM={guessHeights}
        onInspect={() => setReceiptOpen(true)}
      />
      <CameraRig shot={shot} layout={layout} />
    </Canvas>
  );
}
