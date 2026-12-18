import { DailyChart } from '../components/DailyChart';
import { EvidenceExport } from '../components/EvidenceExport';
import { LogEntryForm } from '../components/LogEntryForm';
import { LogTable } from '../components/LogTable';
import { PeriodComparison } from '../components/PeriodComparison';
import { SavedNote } from '../components/SavedNote';
import { TwoVoices } from '../components/TwoVoices';
import { addDays } from '../model/dates';
import { formatDate, formatDateRange } from '../model/format';
import { useAppState } from '../state/appState';
import './LogView.css';

const RECEIPT = [
  {
    title: 'Source',
    text: 'Dated meter photos or start/stop records plus flow checks. Mark runtime × flow as an estimate.',
  },
  {
    title: 'Comparison',
    text: 'Sum litres for each period, then divide by palms and calendar days. Show both totals, the signed difference and the date range.',
  },
  {
    title: 'Two voices',
    text: 'Owner: “Would you approve this run?” Operator: “Which block, for how long?” Record their answers and one change they prompted.',
  },
];

export function LogView() {
  const periods = useAppState((state) => state.periods);
  const blockName = useAppState((state) => state.block.name);

  const protocol = [
    {
      when: formatDateRange(periods.baseline.start, periods.baseline.end),
      title: 'Log the usual routine',
      text: 'Record each start, stop, active valve, palm count and any missed run. Prefer meter readings. Otherwise measure the block’s flow under its usual valve settings and repeat the check.',
    },
    {
      when: formatDateRange(periods.trial.start, periods.trial.end),
      title: 'Try the reviewed plan',
      text: 'The owner checks the proposed schedule. The operator explains it back, then runs, changes or declines it. Record what actually happened, including days with no run.',
    },
    {
      when: formatDate(addDays(periods.trial.end, 1), true),
      title: 'Compare like with like',
      text: 'Report litres per palm per day for each complete period. Show weather demand, rain, valve changes, leaks and missing days alongside the result.',
    },
  ];

  return (
    <main className="page on-paper">
      <div className="page__inner">
        <header className="page__header">
          <p className="label">Field evidence</p>
          <h1 className="page__title">What changed at the real pump?</h1>
          <p className="page__lede">
            One block, one owner and one operator. Following the same valve through both periods
            gives the judges an observation they can inspect.
          </p>
        </header>

        <PeriodComparison />

        <section className="log-view__section" aria-labelledby="daily-title">
          <h2 id="daily-title">Day by day</h2>
          <DailyChart />
        </section>

        <section className="log-view__section" aria-labelledby="add-title">
          <h2 id="add-title">Log a run for {blockName}</h2>
          <LogEntryForm />
        </section>

        <section className="log-view__section" aria-labelledby="log-title">
          <h2 id="log-title">Logged pumping</h2>
          <LogTable />
          <SavedNote />
        </section>

        <section className="log-view__section" aria-labelledby="voices-title">
          <h2 id="voices-title">Two voices</h2>
          <TwoVoices />
        </section>

        <section className="log-view__section" aria-labelledby="evidence-title">
          <h2 id="evidence-title">Evidence file</h2>
          <EvidenceExport />
        </section>

        <div className="log-view__protocol">
          <section aria-labelledby="protocol-title">
            <p className="label" id="protocol-title">
              Field protocol
            </p>
            <ol className="timeline">
              {protocol.map((step) => (
                <li key={step.title}>
                  <p className="label timeline__when">{step.when}</p>
                  <h3>{step.title}</h3>
                  <p className="prose">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <aside className="aside aside--ink on-ink">
            <p className="label">What the receipt shows</p>
            <ol className="log-view__receipt">
              {RECEIPT.map((item, index) => (
                <li key={item.title}>
                  <h3>
                    <span className="tabular">0{index + 1}</span> {item.title}
                  </h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        <p className="page__foot">
          If flow or field access falls through, report user-test evidence and a labelled
          simulation. Water reduction remains unverified.
        </p>
      </div>
    </main>
  );
}
