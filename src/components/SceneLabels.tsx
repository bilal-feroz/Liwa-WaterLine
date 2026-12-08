import { useRef, type ReactNode } from 'react';
import { formatLitres, formatNumber } from '../model/format';
import { palmShareLitres, runLitres } from '../model/volume';
import { registerLabel, type AnchorId } from '../scene/anchors';
import { useAppState } from '../state/appState';
import { useFocusedPalm } from '../state/palmFocus';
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
 * What the palm in focus is given: its equal share of the run on the dial, of
 * the usual run, and of the plan once that is out. It is a share of what the
 * valve delivers, and says so, because nothing here measures one palm.
 */
function PalmNote() {
  const palm = useFocusedPalm();
  const { block, review } = useFarmRecord();
  const dialMinutes = useAppState((state) => state.dialMinutes);
  const planRevealed = useAppState((state) => state.planRevealed);
  const run = useRun();

  const palms = Math.max(block.palms, 1);
  const share = (minutes: number) => formatLitres(palmShareLitres(runLitres(minutes, block.flowLpm), palms));

  const soFar = useRef<HTMLElement>(null);
  useRunFrame((now) => {
    if (soFar.current) soFar.current.textContent = share(now.minute);
  });

  return (
    <Label id="palm" className="scene-label--palm" hidden={palm === null}>
      {palm && (
        <>
          <strong>
            Palm {palm.index + 1} <em>row {palm.row}, place {palm.place}</em>
          </strong>
          <dl>
            <div>
              <dt>On the dial, {dialMinutes} min</dt>
              <dd>{share(dialMinutes)}</dd>
            </div>
            <div>
              <dt>Usual run, {block.usualMinutes} min</dt>
              <dd>{share(block.usualMinutes)}</dd>
            </div>
            {planRevealed && (
              <div className={review.decision === 'hold' ? 'is-hold' : 'is-plan'}>
                <dt>
                  {review.decision === 'hold' ? 'On hold' : 'Farm plan'}, {review.minutes} min
                </dt>
                <dd>{share(review.minutes)}</dd>
              </div>
            )}
            {run.phase !== 'idle' && (
              <div className="is-live">
                <dt>This run so far</dt>
                <dd ref={soFar} />
              </div>
            )}
          </dl>
          <small>An equal share of one run across {formatNumber(block.palms)} palms</small>
        </>
      )}
    </Label>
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

      <PalmNote />
    </div>
  );
}
