import { Canvas } from '@react-three/fiber';
import { useMemo } from 'react';
import { columnHeightM, runLitres } from '../model/volume';
import { tallyVotes, topGuesses } from '../remote/votes';
import { setReceiptOpen } from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
import { CameraRig } from './CameraRig';
import { Irrigation } from './Irrigation';
import { farmLayout } from './layout';
import { Lights } from './Lights';
import { Palms } from './Palms';
import { ScaleFigure } from './ScaleFigure';
import { Tank } from './Tank';
import { Terrain } from './Terrain';

const INK = '#0b2226';
/** A hall of phones would otherwise fill the glass with lines. */
const MAX_VOTE_LINES = 8;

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
  // Guesses locked on the stage, plus the runtimes most phones agree on.
  const guessHeights = useMemo(() => {
    const minutes = new Set([...guesses, ...topGuesses(tallyVotes(votes), MAX_VOTE_LINES)]);
    return [...minutes].map((m) => columnHeightM(runLitres(m, block.flowLpm)));
  }, [guesses, votes, block.flowLpm]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 36, near: 0.1, far: 600 }}
      gl={{ antialias: true }}
      aria-label="3D view of the date farm with the water tank"
      role="img"
    >
      <color attach="background" args={[INK]} />
      <Lights layout={layout} />
      <Terrain layout={layout} />
      <Palms layout={layout} />
      <Irrigation layout={layout} />
      <ScaleFigure position={layout.figure} />
      <Tank
        position={layout.tank}
        waterline={waterline}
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
