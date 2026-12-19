import { BlockRecordForm } from '../components/BlockRecordForm';
import { RunCompare } from '../components/RunCompare';
import { SOURCES } from '../data/sources';
import { KC_OFFSET, KC_SLOPE } from '../model/cropCoefficient';
import { formatDate, formatDateRange, formatLitres, formatNumber } from '../model/format';
import { CHECK_LABEL } from '../model/labels';
import { runLitres } from '../model/volume';
import { useFarmRecord } from '../state/record';
import { hrefFor } from '../state/route';
import './MinutesView.css';

const CHECKS = [
  {
    text: 'Get dated ET0 for the farm coordinates, for example from Meteomatics. Check it against a nearby station for the same date. Sum the seven daily estimates for the weekly plan.',
    cite: null,
  },
  {
    text: 'Use Sentinel-2 as a block-level cue. Its finest bands are 10 m. Check cover against dated high-resolution imagery or a field sample. Use the checked value for small or mixed blocks.',
    cite: '[4]',
  },
  {
    text: 'A well reading (ECw) and a soil reading (ECe) measure different things. Review drainage, salinity and the study allowance locally. Unknown conditions trigger a check before a cut.',
    cite: '[2,5]',
  },
];

export function MinutesView() {
  const { block, plan, review } = useFarmRecord();

  const days = plan.days.length;
  const meanEt0 = plan.days.reduce((sum, day) => sum + day.et0Mm, 0) / days;
  const meanDemand = plan.days.reduce((sum, day) => sum + day.demandLitresPerPalm, 0) / days;
  const meanAllowed = plan.weeklyLitresPerPalm / days;
  const cover = block.groundCover;
  const slabLitres = Math.abs(runLitres(block.usualMinutes, block.flowLpm) - plan.litresPerRun);
  const longer = Math.max(block.usualMinutes, plan.minutes);
  const shorter = Math.min(block.usualMinutes, plan.minutes);

  const rows = [
    {
      term: 'Weather + canopy',
      text: (
        <>
          Reference evapotranspiration (ET0) averages {formatNumber(meanEt0, 1)} mm/day over{' '}
          {formatDateRange(plan.startDate, plan.endDate)}. Palm crowns cover{' '}
          {formatNumber(cover * 100)}% of the block.
        </>
      ),
    },
    {
      term: 'Crop coefficient',
      text: (
        <>
          {KC_SLOPE} × {formatNumber(cover, 2)} − {KC_OFFSET} = {formatNumber(plan.kc, 2)}. This
          equation uses fractional ground cover. [3]
        </>
      ),
    },
    {
      term: 'Palm demand',
      text: (
        <>
          {formatNumber(plan.kc, 2)} × {formatNumber(meanEt0, 1)} × {formatNumber(plan.areaPerPalmM2)}{' '}
          m² = {formatLitres(meanDemand, 2)} per palm per day at {block.rowSpacingM} ×{' '}
          {block.palmSpacingM} m spacing.
        </>
      ),
    },
    {
      term: 'Trial allowance',
      text: (
        <>
          {formatNumber(meanDemand, 2)} × {plan.allowance} = {formatNumber(meanAllowed, 2)}{' '}
          L/palm/day, including the study’s allowances. [2]
        </>
      ),
    },
    {
      term: 'Valve runtime',
      text: (
        <>
          {formatNumber(meanAllowed, 2)} × {formatNumber(block.palms)} palms ÷{' '}
          {formatNumber(block.flowLpm)} L/min
          {block.runsPerDay > 1 && ` ÷ ${block.runsPerDay} runs a day`} ={' '}
          {formatNumber(plan.exactMinutes, 2)} min. Round to {plan.minutes} for each run.
        </>
      ),
    },
  ];

  return (
    <main className="page on-paper">
      <div className="page__inner">
        <header className="page__header">
          <p className="label">Where the minutes come from</p>
          <h1 className="page__title">From a palm canopy to a pump dial.</h1>
          <p className="page__lede">
            A published Abu Dhabi date-palm model supplies the starting estimate. The pilot checks
            whether it fits this block before issuing a change. [2–5]
          </p>
        </header>

        <div className="minutes">
          <section className="minutes__derivation" aria-labelledby="derivation-title">
            <p className="label" id="derivation-title">
              {block.name}, an average day this week
            </p>
            <dl className="minutes__rows tabular">
              {rows.map((row) => (
                <div key={row.term}>
                  <dt>{row.term}</dt>
                  <dd>{row.text}</dd>
                </div>
              ))}
            </dl>

            {review.decision === 'hold' ? (
              <div className="minutes__result minutes__result--hold">
                <p>
                  Hold reduction: keep {review.minutes} min. The model says {plan.minutes}, but a
                  cut waits for these checks.
                </p>
                <ul>
                  {review.blocking.map((check) => (
                    <li key={check}>
                      <strong>{CHECK_LABEL[check].title}.</strong> {CHECK_LABEL[check].detail}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="minutes__result tabular">
                Floating slab = ({longer} − {shorter}) min × {formatNumber(block.flowLpm)} L/min ={' '}
                {formatLitres(slabLitres)}.
              </p>
            )}

            <RunCompare block={block} plan={plan} review={review} />

            {review.advisory.length > 0 && (
              <ul className="minutes__advisory">
                {review.advisory.map((check) => (
                  <li key={check}>
                    <strong>{CHECK_LABEL[check].title}.</strong> {CHECK_LABEL[check].detail}
                  </li>
                ))}
              </ul>
            )}

            <a className="more-link" href={hrefFor('waterline')}>
              <span aria-hidden="true">‹</span> Return to the 3D waterline
            </a>
          </section>

          <aside className="aside">
            <p className="label">What must be checked</p>
            {CHECKS.map((check) => (
              <p key={check.text}>
                {check.text} {check.cite}
              </p>
            ))}
          </aside>
        </div>

        <section className="minutes__section" aria-labelledby="days-title">
          <h2 id="days-title">Seven daily estimates, summed</h2>
          <div className="table-scroll">
            <table className="data-table tabular">
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">ET0, mm</th>
                  <th scope="col">Demand, L per palm</th>
                  <th scope="col">With allowance, L per palm</th>
                </tr>
              </thead>
              <tbody>
                {plan.days.map((day) => (
                  <tr key={day.date}>
                    <th scope="row">{formatDate(day.date)}</th>
                    <td>{formatNumber(day.et0Mm, 1)}</td>
                    <td>{formatNumber(day.demandLitresPerPalm, 1)}</td>
                    <td>{formatNumber(day.allowedLitresPerPalm, 1)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Week</th>
                  <td>{formatNumber(meanEt0 * days, 1)}</td>
                  <td>{formatNumber(meanDemand * days, 1)}</td>
                  <td>{formatNumber(plan.weeklyLitresPerPalm, 1)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="prose">
            {formatNumber(plan.weeklyLitresPerPalm, 1)} L per palm over {plan.runs} runs is{' '}
            {formatNumber(plan.weeklyLitresPerPalm / plan.runs, 1)} L per palm per run, before
            rounding the runtime to {plan.minutes} minutes.
          </p>
        </section>

        <section className="minutes__section" aria-labelledby="record-title">
          <h2 id="record-title">The block record</h2>
          <p className="prose">
            Mapped with the owner at the farm gate. Change a value and the plan, the tank and the
            message all follow.
          </p>
          <BlockRecordForm />
        </section>

        <section className="minutes__section" aria-labelledby="sources-title">
          <h2 id="sources-title">Sources</h2>
          <ol className="minutes__sources">
            {SOURCES.map((source) => (
              <li key={source.number} value={source.number}>
                <strong>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.title}
                  </a>
                </strong>
                <span className="prose">{source.note}</span>
              </li>
            ))}
          </ol>
        </section>

        <p className="page__foot">
          Real schedules also use the block’s actual run frequency and active valves. The 1.5 study
          factor already includes salt leaching.
        </p>
      </div>
    </main>
  );
}
