import type { ReactNode } from 'react';
import { formatLitres } from '../model/format';
import { registerLabel, type AnchorId } from '../scene/anchors';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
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
 * The labels pinned to the tank. They live in the DOM, over the canvas, and
 * are moved by the scene's anchors. The same numbers are in the readout
 * panel, so this layer is hidden from assistive technology.
 */
export function SceneLabels() {
  const { review } = useFarmRecord();
  const w = useWaterline();
  const shot = useAppState((state) => state.shot);
  const planRevealed = useAppState((state) => state.planRevealed);

  const atTank = shot === 'tank';
  const captions = tankCaptions(w, review, planRevealed);

  return (
    <div className="scene-labels" aria-hidden="true">
      <Label id="slab" className="scene-label--slab" hidden={!atTank || w.slabLitres === 0}>
        <strong>{formatLitres(w.slabLitres)}</strong>
        <span>{captions.slab}</span>
      </Label>

      <Label id="water" className="scene-label--water" hidden={!atTank || w.baseLitres === 0}>
        <strong>{formatLitres(w.baseLitres)}</strong>
        <span>{captions.water}</span>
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
    </div>
  );
}
