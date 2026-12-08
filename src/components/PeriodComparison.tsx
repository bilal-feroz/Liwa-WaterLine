import { useMemo } from 'react';
import { formatDate, formatLitres, formatNumber, formatSigned } from '../model/format';
import { comparePeriods, summarisePeriod, type PeriodSummary } from '../model/pumpLog';
import { setPeriodDates } from '../state/actions';
import { useAppState } from '../state/appState';
import './PeriodComparison.css';

const listDays = (days: readonly string[]) => days.map((day) => formatDate(day)).join(', ');

function PeriodCard({ id, summary }: { id: 'baseline' | 'trial'; summary: PeriodSummary }) {
  const { period } = summary;
  const logged = summary.calendarDays - summary.missingDays.length;

  return (
    <article className="period">
      <header className="period__header">
        <h3>{period.label}</h3>
        <div className="period__tags">
          {summary.synthetic && <span className="tag tag--hold">Synthetic</span>}
          {logged > 0 && (
            <span className="tag">{summary.estimated ? 'Runtime × flow estimate' : 'Meter'}</span>
          )}
        </div>
      </header>

      <div className="period__dates">
        <label className="field">
          From
          <input
            type="date"
            value={period.start}
            max={period.end}
            onChange={(event) => setPeriodDates(id, { start: event.target.value })}
          />
        </label>
        <label className="field">
          To
          <input
            type="date"
            value={period.end}
            min={period.start}
            onChange={(event) => setPeriodDates(id, { end: event.target.value })}
          />
        </label>
      </div>

      {logged === 0 ? (
        <p className="period__empty">No entries yet for these dates.</p>
      ) : (
        <>
          <p className="period__figure tabular">
            <strong>{formatNumber(summary.litresPerPalmPerDay, 1)}</strong>
            <span>L per palm per day</span>
          </p>
          <dl className="period__rows tabular">
            <div>
              <dt>Total</dt>
              <dd>
                {formatLitres(summary.totalLitres)} over {summary.calendarDays} calendar days
              </dd>
            </div>
            <div>
              <dt>Pumped</dt>
              <dd>
                {formatNumber(summary.totalMinutes)} min in {summary.runs}{' '}
                {summary.runs === 1 ? 'run' : 'runs'}
              </dd>
            </div>
            {summary.noRunDays.length > 0 && (
              <div>
                <dt>No run</dt>
                <dd>{listDays(summary.noRunDays)}</dd>
              </div>
            )}
            {summary.missingDays.length > 0 && (
              <div className="period__missing">
                <dt>Not logged</dt>
                <dd>{listDays(summary.missingDays)}</dd>
              </div>
            )}
          </dl>
        </>
      )}
    </article>
  );
}

/**
 * The receipt: litres per palm per day for each period, both totals, the
 * signed difference and the date ranges. Incomplete periods are not compared.
 */
export function PeriodComparison() {
  const block = useAppState((state) => state.block);
  const runs = useAppState((state) => state.runs);
  const periods = useAppState((state) => state.periods);

  const comparison = useMemo(
    () =>
      comparePeriods(
        summarisePeriod(runs, periods.baseline, block),
        summarisePeriod(runs, periods.trial, block),
      ),
    [runs, periods, block],
  );
  const { baseline, trial } = comparison;
  const unlogged = baseline.missingDays.length + trial.missingDays.length;
  const synthetic = baseline.synthetic || trial.synthetic;

  return (
    <section className="comparison" aria-label="Period comparison">
      <div className="comparison__periods">
        <PeriodCard id="baseline" summary={baseline} />
        <PeriodCard id="trial" summary={trial} />
      </div>

      <div className={`comparison__result${comparison.comparable ? '' : ' is-pending'}`}>
        <p className="label">Signed difference</p>
        {comparison.comparable ? (
          <>
            <p className="comparison__difference tabular">
              {formatSigned(comparison.differenceLitresPerPalmPerDay, 1)} L per palm per day
            </p>
            <p className="tabular">
              {comparison.percentChange !== null &&
                `${formatSigned(comparison.percentChange, 0)}% against the usual routine. `}
              {formatLitres(trial.totalLitres)} against {formatLitres(baseline.totalLitres)} in total.
            </p>
            {synthetic && (
              <p className="comparison__warning">
                This comparison includes synthetic example entries. It is a labelled simulation, not
                a field result.
              </p>
            )}
          </>
        ) : (
          <p className="comparison__pending">
            Not comparable yet. {unlogged} {unlogged === 1 ? 'day has' : 'days have'} no entry. Log
            every day in both periods, including days with no run.
          </p>
        )}
        <p className="comparison__caveat">
          A short before/after comparison has limited causal power. Report weather demand, rain,
          valve changes and leaks alongside it. Water reduction stays unverified until the pilot
          log is complete.
        </p>
      </div>
    </section>
  );
}
