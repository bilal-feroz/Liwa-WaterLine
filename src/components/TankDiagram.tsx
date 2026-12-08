import { formatLitres } from '../model/format';
import { columnHeightM, runLitres } from '../model/volume';
import { setReceiptOpen } from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
import { isPumping } from '../state/runClock';
import { useRun } from '../state/useRun';
import { tankCaptions } from './tankCaptions';
import { DIAGRAM, tankDiagramLayout } from './tankDiagramMath';
import './TankDiagram.css';

/**
 * The tank drawn flat, for devices that cannot run the 3D scene. It reads the
 * same record as the scene, so the dial, the volume and the receipt still
 * agree, and it fills by the minute while a run plays.
 */
export function TankDiagram() {
  const { block, review } = useFarmRecord();
  const w = useWaterline();
  const planRevealed = useAppState((state) => state.planRevealed);
  const run = useRun();
  const pumping = isPumping(run);

  const heightFor = (minutes: number) => columnHeightM(runLitres(minutes, block.flowLpm));
  const planHeightM = planRevealed ? heightFor(review.minutes) : null;
  // While a run plays the tank shows what has been pumped so far, not the comparison.
  const pumpedLitres = runLitres(run.minute, block.flowLpm);
  const pumpedM = heightFor(run.minute);
  const { tank, water, slab, planY, figure, marks } = tankDiagramLayout(
    pumping
      ? {
          waterline: {
            usualHeightM: w.usualHeightM,
            baseHeightM: Math.min(pumpedM, w.usualHeightM),
            slabHeightM: Math.max(0, pumpedM - w.usualHeightM),
          },
          planHeightM,
          lifted: false,
          reserveHeightM: heightFor(run.target),
        }
      : { waterline: w, planHeightM },
  );
  const captions = tankCaptions(w, review, planRevealed);
  const waterLitres = pumping ? pumpedLitres : w.baseLitres;
  const waterCaption = pumping ? 'pumped so far' : captions.water;

  const labelX = tank.x + tank.width + 46;
  const leaderX = tank.x + tank.width + 8;
  const headR = figure.width * 0.3;

  const summary = [
    `Tank on a 1 square metre footprint.`,
    water ? `${formatLitres(waterLitres)}, ${waterCaption}.` : '',
    slab && !pumping ? `${formatLitres(w.slabLitres)}, ${captions.slab}.` : '',
    captions.plan ? `${captions.plan}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="tank-diagram">
      <svg
        viewBox={`0 0 ${DIAGRAM.width} ${DIAGRAM.height}`}
        role="img"
        aria-label={summary}
        preserveAspectRatio="xMidYMid meet"
      >
        <line className="tank-diagram__ground" x1="40" x2={DIAGRAM.width - 40} y1={DIAGRAM.ground} y2={DIAGRAM.ground} />

        {/* A 1.70 m person, to the same scale as the water. */}
        <g className="tank-diagram__figure">
          <circle cx={figure.x + figure.width / 2} cy={figure.y + headR} r={headR} />
          <rect
            x={figure.x}
            y={figure.y + headR * 2.3}
            width={figure.width}
            height={figure.height - headR * 2.3}
            rx={figure.width * 0.22}
          />
        </g>
        <text className="tank-diagram__note" x={figure.x + figure.width / 2} y={DIAGRAM.ground + 20} textAnchor="middle">
          1.70 m person
        </text>

        {water && <rect className="tank-diagram__water" {...water} />}

        {slab && (
          <rect
            className="tank-diagram__slab"
            {...slab}
            rx="2"
            onClick={pumping ? undefined : () => setReceiptOpen(true)}
          />
        )}

        {marks.map((y) => (
          <line key={y} className="tank-diagram__mark" x1={tank.x} x2={tank.x + 10} y1={y} y2={y} />
        ))}

        {/* The glass: the usual run, whatever the dial says. */}
        <rect className="tank-diagram__glass" {...tank} />

        {planY !== null && (
          <g className={captions.hold ? 'tank-diagram__plan is-hold' : 'tank-diagram__plan'}>
            <line x1={tank.x - 14} x2={tank.x + tank.width + 14} y1={planY} y2={planY} />
            <text x={tank.x - 20} y={planY + 4} textAnchor="end">
              {captions.plan}
            </text>
          </g>
        )}

        {slab && !pumping && (
          <g className="tank-diagram__label tank-diagram__label--slab">
            <line x1={leaderX} x2={labelX - 8} y1={slab.y + slab.height / 2} y2={slab.y + slab.height / 2} />
            <text x={labelX} y={slab.y + slab.height / 2 - 2}>
              <tspan className="tank-diagram__litres">{formatLitres(w.slabLitres)}</tspan>
              <tspan className="tank-diagram__caption" x={labelX} dy="18">
                {captions.slab}
              </tspan>
            </text>
          </g>
        )}

        {water && (
          <g className="tank-diagram__label tank-diagram__label--water">
            <line x1={leaderX} x2={labelX - 8} y1={water.y + water.height / 2} y2={water.y + water.height / 2} />
            <text x={labelX} y={water.y + water.height / 2 - 2}>
              <tspan className="tank-diagram__litres">{formatLitres(waterLitres)}</tspan>
              <tspan className="tank-diagram__caption" x={labelX} dy="18">
                {waterCaption}
              </tspan>
            </text>
          </g>
        )}
      </svg>
      <p className="tank-diagram__why label">Flat view / fixed 1 m² footprint</p>
    </div>
  );
}
