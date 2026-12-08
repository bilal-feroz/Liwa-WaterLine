import { useRef, type ReactNode } from 'react';
import { formatLitres } from '../model/format';
import { runLitres } from '../model/volume';
import { registerLabel, type AnchorId } from '../scene/anchors';
import { useAppState } from '../state/appState';
import { togglePump } from '../state/pump';
import { useFarmRecord, useWaterline } from '../state/record';
import { isPumping } from '../state/runClock';
import { useRun, useRunFrame } from '../state/useRun';
import { tankCaptions } from './tankCaptions';
import '../scene/scene.css';

interface LabelProps {
  id: AnchorId;
  className: string;
  hidden: boolean;
  children: ReactNode;
}

function Label({ id, className, hidden, children }: LabelProps) {
  return (
    <div
      className="scene-anchor"
      ref={(element) => {
        registerLabel(id, element);
        return () => registerLabel(id, null);
      }}
    >
      <div className={`scene-label ${className}${hidden ? ' is-hidden' : ''}`}>{children}</div>
    </div>
  );
}

/**
 * The labels pinned to the scene. They live in the DOM, over the canvas, and
 * are moved by the scene's anchors. The same numbers and the same pump button
 * are in the panels, so this layer is hidden from assistive technology.
 */
export function SceneLabels() {
  const { block, review } = useFarmRecord();
  const w = useWaterline();
  const shot = useAppState((state) => state.shot);
  const planRevealed = useAppState((state) => state.planRevealed);
  const run = useRun();
  const pumping = isPumping(run);

  // While a run plays, the water's label counts what has been pumped so far.
  const pumped = useRef<HTMLElement>(null);
  useRunFrame((now) => {
    if (pumped.current) pumped.current.textContent = formatLitres(runLitres(now.minute, block.flowLpm));
  });

  const atTank = shot === 'tank';
  // From far off and at the pump itself. Among the palms it would float in the fronds.
  const pumpInView = shot === 'dunes' || shot === 'block' || shot === 'pump';
  const captions = tankCaptions(w, review, planRevealed);

  return (
    <div className="scene-labels" aria-hidden="true">
      <Label id="slab" className="scene-label--slab" hidden={!atTank || pumping || w.slabLitres === 0}>
        <strong>{formatLitres(w.slabLitres)}</strong>
        <span>{captions.slab}</span>
      </Label>

      <Label
        id="water"
        className="scene-label--water"
        hidden={!atTank || (pumping ? run.phase !== 'running' : w.baseLitres === 0)}
      >
        {pumping ? (
          <>
            <strong key="live" ref={pumped} />
            <span>pumped so far</span>
          </>
        ) : (
          <>
            <strong key="rest">{formatLitres(w.baseLitres)}</strong>
            <span>{captions.water}</span>
          </>
        )}
      </Label>

      {planRevealed && (
        <Label
          id="plan"
          className={`scene-label--plan${captions.hold ? ' is-hold' : ''}`}
          hidden={!atTank}
        >
          {captions.plan}
        </Label>
      )}

      <Label id="figure" className="scene-label--figure" hidden={!atTank}>
        1.70 m person
      </Label>

      <Label id="pump" className={`scene-label--pump${pumping ? ' is-on' : ''}`} hidden={!pumpInView}>
        <button type="button" tabIndex={-1} onClick={togglePump} disabled={!pumpInView}>
          <i />
          {pumping ? 'Stop the pump' : 'Start the pump'}
        </button>
      </Label>
    </div>
  );
}
