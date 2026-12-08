import type { ReactNode } from 'react';
import { formatLitres } from '../model/format';
import { registerLabel, type AnchorId } from '../scene/anchors';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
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
  const hold = review.decision === 'hold';
  const paused = hold && planRevealed && w.direction === 'less';

  const minutesApart = Math.abs(w.differenceMinutes);
  const baseMinutes = Math.min(w.usualMinutes, w.chosenMinutes);
  const slabCaption = paused
    ? 'reduction on hold'
    : w.direction === 'more'
      ? `${minutesApart} extra ${minutesApart === 1 ? 'minute' : 'minutes'}`
      : `${minutesApart}-minute difference`;
  const waterCaption =
    w.direction === 'more' ? `${baseMinutes}-minute usual run` : `${baseMinutes}-minute run`;

  return (
    <div className="scene-labels" aria-hidden="true">
      <Label id="slab" className="scene-label--slab" hidden={!atTank || w.slabLitres === 0}>
        <strong>{formatLitres(w.slabLitres)}</strong>
        <span>{slabCaption}</span>
      </Label>

      <Label id="water" className="scene-label--water" hidden={!atTank || w.baseLitres === 0}>
        <strong>{formatLitres(w.baseLitres)}</strong>
        <span>{waterCaption}</span>
      </Label>

      {planRevealed && (
        <Label id="plan" className={`scene-label--plan${hold ? ' is-hold' : ''}`} hidden={!atTank}>
          {hold ? `Hold: keep ${review.minutes} min` : `Farm plan: ${review.minutes} min`}
        </Label>
      )}

      <Label id="figure" className="scene-label--figure" hidden={!atTank}>
        1.70 m person
      </Label>
    </div>
  );
}
