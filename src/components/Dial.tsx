import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { angleForValue, angleFromOffset, polar, valueFromAngle } from './dialMath';
import './Dial.css';

interface DialProps {
  /** Runtime on the dial, minutes. */
  value: number;
  min?: number;
  max: number;
  step?: number;
  /** The run the operator does today, marked on the scale. */
  usual: number;
  /** The farm plan, marked once it has been revealed. */
  plan?: number | null;
  /** True when the plan mark means "hold", not a new runtime. */
  hold?: boolean;
  /** Minute a run has reached, while there is one to show. The ticks behind it light up. */
  progress?: number | null;
  onChange(value: number): void;
  onDragStart?(): void;
  onDragEnd?(): void;
}

const SIZE = 240;
const C = SIZE / 2;
const DEAD_ZONE_PX = 10;

export function Dial({
  value,
  min = 0,
  max,
  step = 1,
  usual,
  plan = null,
  hold = false,
  progress = null,
  onChange,
  onDragStart,
  onDragEnd,
}: DialProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const latest = useRef(value);
  latest.current = value;

  const update = (event: PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) < DEAD_ZONE_PX) return;
    const next = valueFromAngle({
      angle: angleFromOffset(dx, dy),
      min,
      max,
      step,
      previous: latest.current,
    });
    if (next !== latest.current) onChange(next);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    onDragStart?.();
    update(event);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) update(event);
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onDragEnd?.();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      PageUp: value + step * 5,
      PageDown: value - step * 5,
      Home: min,
      End: max,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(Math.min(max, Math.max(min, next)));
  };

  const ticks = [];
  for (let minute = min; minute <= max; minute += 1) {
    const major = (minute - min) % 5 === 0;
    const angle = angleForValue(minute, min, max);
    const outer = polar(C, C, 106, angle);
    const inner = polar(C, C, major ? 90 : 97, angle);
    ticks.push(
      <line
        key={minute}
        className={`dial__tick${major ? ' dial__tick--major' : ''}${minute <= value ? ' is-on' : ''}${
          progress !== null && minute <= progress ? ' is-run' : ''
        }`}
        x1={outer.x}
        y1={outer.y}
        x2={inner.x}
        y2={inner.y}
      />,
    );
  }

  const numerals = [];
  for (let minute = min; minute <= max; minute += 10) {
    const point = polar(C, C, 76, angleForValue(minute, min, max));
    numerals.push(
      <text key={minute} className="dial__numeral" x={point.x} y={point.y}>
        {minute}
      </text>,
    );
  }

  const needleTip = polar(C, C, 62, angleForValue(value, min, max));
  const usualMark = polar(C, C, 114, angleForValue(usual, min, max));
  const planMark = plan === null ? null : polar(C, C, 114, angleForValue(plan, min, max));
  // The run's own hand: a short bright stroke riding the tick ring.
  const sweepAngle = progress === null ? null : angleForValue(Math.min(Math.max(progress, min), max), min, max);
  const sweep = sweepAngle === null ? null : { from: polar(C, C, 84, sweepAngle), to: polar(C, C, 110, sweepAngle) };

  return (
    <div
      className="dial"
      role="slider"
      tabIndex={0}
      aria-label="Pump runtime"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} minutes`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
    >
      <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        {ticks}
        {numerals}

        <circle className="dial__mark dial__mark--usual" cx={usualMark.x} cy={usualMark.y} r="4" />
        {planMark && (
          <circle
            className={`dial__mark dial__mark--plan${hold ? ' is-hold' : ''}`}
            cx={planMark.x}
            cy={planMark.y}
            r="5"
          />
        )}

        {sweep && (
          <line className="dial__sweep" x1={sweep.from.x} y1={sweep.from.y} x2={sweep.to.x} y2={sweep.to.y} />
        )}

        <line className="dial__needle" x1={C} y1={C} x2={needleTip.x} y2={needleTip.y} />
        <circle className="dial__hub" cx={C} cy={C} r="7" />

        <text className="dial__value" x={C} y={196}>
          {value} min
        </text>
      </svg>
    </div>
  );
}
