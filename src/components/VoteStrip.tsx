import type { VoteTally } from '../remote/votes';
import './VoteStrip.css';

interface VoteStripProps {
  tally: VoteTally;
  dialMax: number;
  usualMinutes: number;
  /** The revealed plan, or null before the reveal. */
  planMinutes: number | null;
}

const WIDTH = 260;
const HEIGHT = 56;
const BASE = 44;

/** The room's guesses along the dial: one bar per runtime, taller where more phones agree. */
export function VoteStrip({ tally, dialMax, usualMinutes, planMinutes }: VoteStripProps) {
  const x = (minutes: number) => 6 + (Math.min(minutes, dialMax) / dialMax) * (WIDTH - 12);
  const summary =
    tally.count === 0
      ? 'No guesses yet.'
      : `${tally.count} ${tally.count === 1 ? 'guess' : 'guesses'}, from ${tally.lowest} to ${tally.highest} minutes. Middle guess ${tally.median} minutes.`;

  return (
    <svg className="vote-strip" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={summary}>
      <line className="vote-strip__axis" x1="6" x2={WIDTH - 6} y1={BASE} y2={BASE} />

      {tally.bins.map((bin) => {
        const height = 6 + (bin.count / tally.busiest) * 30;
        return (
          <rect
            key={bin.minutes}
            className="vote-strip__bar"
            x={x(bin.minutes) - 2}
            y={BASE - height}
            width="4"
            height={height}
            rx="1.5"
          />
        );
      })}

      <line className="vote-strip__usual" x1={x(usualMinutes)} x2={x(usualMinutes)} y1="4" y2={BASE} />
      {planMinutes !== null && (
        <line className="vote-strip__plan" x1={x(planMinutes)} x2={x(planMinutes)} y1="4" y2={BASE} />
      )}

      <text className="vote-strip__tick" x="6" y={HEIGHT - 1}>
        0
      </text>
      <text className="vote-strip__tick" x={WIDTH - 6} y={HEIGHT - 1} textAnchor="end">
        {dialMax} min
      </text>
    </svg>
  );
}
