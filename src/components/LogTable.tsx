import { downloadText } from '../lib/download';
import { formatDate, formatLitres } from '../model/format';
import { RUN_STATUS_LABEL, VOLUME_SOURCE_LABEL } from '../model/labels';
import { logToCsv } from '../model/logCsv';
import { runVolume, sortRunsNewestFirst, type RunStatus } from '../model/pumpLog';
import { loadExampleLog, removeExampleLog, removeRun } from '../state/actions';
import { useAppState } from '../state/appState';
import './LogTable.css';

const STATUS_TAG: Record<RunStatus, string> = {
  logged: 'tag',
  'as-planned': 'tag tag--plan',
  changed: 'tag tag--hold',
  missed: 'tag',
};

/** The owner's view of the logged pumping, newest first. */
export function LogTable() {
  const block = useAppState((state) => state.block);
  const allRuns = useAppState((state) => state.runs);
  const runs = sortRunsNewestFirst(allRuns.filter((run) => run.blockId === block.id));
  const hasExample = runs.some((run) => run.synthetic);

  const download = () =>
    downloadText(`liwa-waterline-pump-log-${block.id}.csv`, logToCsv(runs, block), 'text/csv;charset=utf-8');

  return (
    <div className="log-table">
      <div className="log-table__actions">
        {hasExample ? (
          <button type="button" className="button button--quiet" onClick={removeExampleLog}>
            Remove the synthetic entries
          </button>
        ) : (
          <button type="button" className="button button--quiet" onClick={loadExampleLog}>
            Load the synthetic rehearsal log
          </button>
        )}
        <button type="button" className="button button--quiet" onClick={download} disabled={runs.length === 0}>
          Download as CSV
        </button>
      </div>

      {runs.length === 0 ? (
        <p className="log-table__empty">
          No runs logged yet. Reply from the weekly message, add a run above, or load the synthetic
          rehearsal log to see how the comparison reads.
        </p>
      ) : (
        <div className="table-scroll">
          <table className="data-table tabular">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col" className="data-table__text">
                  Status
                </th>
                <th scope="col">Planned</th>
                <th scope="col">Ran</th>
                <th scope="col">Volume</th>
                <th scope="col" className="data-table__text">
                  Source
                </th>
                <th scope="col" className="data-table__text">
                  Note
                </th>
                <th scope="col">
                  <span className="visually-hidden">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => {
                const volume = runVolume(run, block.flowLpm);
                return (
                  <tr key={run.id}>
                    <th scope="row">{formatDate(run.date, true)}</th>
                    <td className="data-table__text">
                      <span className={STATUS_TAG[run.status]}>{RUN_STATUS_LABEL[run.status]}</span>
                    </td>
                    <td>{run.plannedMinutes === null ? 'None' : `${run.plannedMinutes} min`}</td>
                    <td>{run.actualMinutes} min</td>
                    <td>{formatLitres(volume.litres)}</td>
                    <td className="data-table__text">{VOLUME_SOURCE_LABEL[volume.source]}</td>
                    <td className="data-table__text log-table__note">
                      {run.synthetic && <span className="tag tag--hold">Synthetic</span>} {run.note}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="log-table__remove"
                        onClick={() => removeRun(run.id)}
                        aria-label={`Remove the entry for ${formatDate(run.date, true)}`}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
