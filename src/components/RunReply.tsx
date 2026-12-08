import { useState, type FormEvent } from 'react';
import { formatDate } from '../model/format';
import type { PumpRun } from '../model/pumpLog';
import { logRun, removeRun } from '../state/actions';
import { hrefFor } from '../state/route';
import './RunReply.css';

interface RunReplyProps {
  /** Minutes in this week's message. */
  plannedMinutes: number;
  /** True while the "Changed / ask" form is open. */
  changing: boolean;
  onDone(): void;
  /** The entry made by the last reply, so it can be shown and undone. */
  logged: PumpRun | null;
  onLogged(run: PumpRun | null): void;
}

/**
 * What happens after the pump stops: the reply becomes a pump-log entry.
 * If the timing changed, the worker enters the actual minutes and a note.
 */
export function RunReply({ plannedMinutes, changing, onDone, logged, onLogged }: RunReplyProps) {
  const [minutes, setMinutes] = useState(String(plannedMinutes));
  const [note, setNote] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const actual = Number(minutes);
    if (!Number.isFinite(actual) || actual < 0) return;
    onLogged(
      logRun({
        plannedMinutes,
        actualMinutes: actual,
        status: actual === 0 ? 'missed' : actual === plannedMinutes ? 'as-planned' : 'changed',
        note,
      }),
    );
    setNote('');
    onDone();
  };

  if (changing) {
    return (
      <form className="run-reply run-reply--form" onSubmit={submit}>
        <p className="label">After the pump stops</p>
        <label className="field">
          Minutes the pump actually ran
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={600}
            step={1}
            required
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
          />
          <span className="field__hint">Enter 0 if the block was not watered.</span>
        </label>
        <label className="field">
          Note or question for the owner
          <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={280} />
        </label>
        <div className="run-reply__buttons">
          <button type="submit" className="button">
            Save to the pump log
          </button>
          <button type="button" className="button button--quiet" onClick={onDone}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (logged) {
    return (
      <div className="run-reply" role="status">
        <p className="label">Logged</p>
        <p className="run-reply__result">
          {formatDate(logged.date, true)}:{' '}
          {logged.status === 'missed'
            ? 'no run'
            : `${logged.actualMinutes} min${logged.status === 'as-planned' ? ', as planned' : `, against ${plannedMinutes} planned`}`}
          .
        </p>
        <div className="run-reply__buttons">
          <a className="more-link" href={hrefFor('log')}>
            See the week’s pumping <span aria-hidden="true">›</span>
          </a>
          <button
            type="button"
            className="more-link"
            onClick={() => {
              removeRun(logged.id);
              onLogged(null);
            }}
          >
            Undo
          </button>
        </div>
      </div>
    );
  }

  return null;
}
