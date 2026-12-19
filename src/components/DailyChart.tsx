import { useMemo } from 'react';
import { loggedDays, type LoggedDay } from '../model/dailyLog';
import { formatDate, formatLitres, formatNumber } from '../model/format';
import { loadExampleLog } from '../state/actions';
import { useAppState } from '../state/appState';
import './DailyChart.css';

const PERIOD_NAME: Record<LoggedDay['period'], string> = {
  baseline: 'Usual routine',
  trial: 'Reviewed plan',
};

/** A round top for the axis: the next multiple of 1,000 L above the tallest day. */
function axisTop(days: readonly LoggedDay[]): number {
  const most = Math.max(0, ...days.map((day) => day.litres ?? 0));
  return Math.max(1000, Math.ceil(most / 1000) * 1000);
}

function describe(day: LoggedDay): string {
  const when = formatDate(day.date);
  if (day.litres === null) return `${when}: no entry`;
  if (day.litres === 0) return `${when}: logged, no run`;
  const parts = [
    `${when}: ${formatLitres(day.litres)} in ${formatNumber(day.minutes)} min`,
    day.estimated ? 'runtime × flow estimate' : 'meter',
  ];
  if (day.dryReported) parts.push('operator said some palms stayed dry');
  return parts.join(' · ');
}

/**
 * Litres pumped each day, usual routine beside the reviewed plan, so a change
 * (or no change) can be seen before it is read. Days with no entry stay empty
 * instead of looking like zero. The table below the chart holds every figure.
 */
export function DailyChart() {
  const runs = useAppState((state) => state.runs);
  const periods = useAppState((state) => state.periods);
  const block = useAppState((state) => state.block);

  const days = useMemo(() => loggedDays(runs, periods, block), [runs, periods, block]);
  const top = axisTop(days);
  const logged = days.filter((day) => day.litres !== null).length;

  if (logged === 0) {
    return (
      <div className="daily-chart__empty">
        <p>
          Nothing logged for these dates yet. Log a run below, or load the synthetic rehearsal log to see
          how each day’s pumping reads.
        </p>
        <button type="button" className="button button--quiet" onClick={loadExampleLog}>
          Load the synthetic rehearsal log
        </button>
      </div>
    );
  }

  return (
    <figure className="daily-chart">
      <figcaption className="daily-chart__caption">
        <span>Litres pumped per day, {block.name}</span>
        <span className="daily-chart__legend">
          {(['baseline', 'trial'] as const).map((id) => (
            <span key={id} className="daily-chart__key">
              <i className={`daily-chart__swatch daily-chart__swatch--${id}`} aria-hidden="true" />
              {PERIOD_NAME[id]}
            </span>
          ))}
        </span>
      </figcaption>

      <div className="daily-chart__plot">
        <div className="daily-chart__axis" aria-hidden="true">
          {[top, top / 2, 0].map((value) => (
            <span key={value} className="tabular">
              {formatNumber(value)}
            </span>
          ))}
        </div>

        <ol className="daily-chart__days">
          {days.map((day, index) => {
            const gapBefore = index > 0 && days[index - 1]?.period !== day.period;
            const height = day.litres === null ? 0 : (day.litres / top) * 100;
            return (
              <li
                key={day.date}
                className={`daily-chart__day daily-chart__day--${day.period}${gapBefore ? ' is-new-period' : ''}`}
                tabIndex={0}
                aria-label={`${PERIOD_NAME[day.period]}, ${describe(day)}`}
              >
                <span className="daily-chart__column">
                  {day.litres === null ? (
                    <span className="daily-chart__missing" />
                  ) : (
                    <span className="daily-chart__bar" style={{ height: `${height}%` }} />
                  )}
                </span>
                <span className="daily-chart__date tabular">{day.date.slice(8)}</span>
                {day.dryReported && (
                  <span className="daily-chart__flag" aria-hidden="true">
                    ✗
                  </span>
                )}
                <span className="daily-chart__tip" role="tooltip">
                  {describe(day)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="daily-chart__note">
        Litres · day of December. An empty dashed slot is a day with no entry. ✗ marks a run where
        the operator said some palms stayed dry.
      </p>
    </figure>
  );
}
