import type { Block } from '../model/block';
import { formatLitres, formatNumber } from '../model/format';
import type { Review } from '../model/review';
import { runLitres } from '../model/volume';
import type { WeeklyPlan } from '../model/weeklyPlan';
import './RunCompare.css';

interface RunCompareProps {
  block: Block;
  plan: Pick<WeeklyPlan, 'days'>;
  review: Review;
}

/**
 * One run, the usual time beside this week's message, as bars on one baseline.
 * Asked for by an engineer who tried the app and wanted the result as a picture,
 * not only as lines of figures.
 */
export function RunCompare({ block, plan, review }: RunCompareProps) {
  const usual = runLitres(block.usualMinutes, block.flowLpm);
  const week = runLitres(review.minutes, block.flowLpm);
  const most = Math.max(usual, week, 1);
  const runsInWeek = plan.days.length * block.runsPerDay;
  const perRun = week - usual;

  const rows = [
    { id: 'usual', name: 'Usual run', minutes: block.usualMinutes, litres: usual },
    {
      id: 'week',
      name: review.decision === 'hold' ? 'This week (cut on hold)' : 'This week’s message',
      minutes: review.minutes,
      litres: week,
    },
  ];

  return (
    <figure className="run-compare">
      <figcaption className="label">One run, in litres</figcaption>
      <ul className="run-compare__rows">
        {rows.map((row) => (
          <li key={row.id} className={`run-compare__row run-compare__row--${row.id}`} tabIndex={0}>
            <span className="run-compare__name">{row.name}</span>
            <span className="run-compare__track">
              <span className="run-compare__bar" style={{ width: `${(row.litres / most) * 100}%` }} />
            </span>
            <span className="run-compare__value tabular">
              {formatNumber(row.minutes)} min · {formatLitres(row.litres)}
            </span>
            <span className="run-compare__tip" role="tooltip">
              {formatNumber(row.minutes)} min × {formatNumber(block.flowLpm)} L/min ={' '}
              {formatLitres(row.litres)} for {block.palms} palms
            </span>
          </li>
        ))}
      </ul>
      <p className="run-compare__note tabular">
        {perRun === 0
          ? 'No change to the run this week.'
          : `${perRun < 0 ? 'Less' : 'More'} by ${formatLitres(Math.abs(perRun))} a run, ${formatLitres(
              Math.abs(perRun) * runsInWeek,
            )} over ${runsInWeek} runs this week, if every run goes as planned.`}{' '}
        {block.synthetic && 'Example values, not a farm measurement.'}
      </p>
    </figure>
  );
}
