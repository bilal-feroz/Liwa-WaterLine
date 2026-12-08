import { useState, type FormEvent } from 'react';
import { todayIso } from '../model/dates';
import type { RunStatus } from '../model/pumpLog';
import { logRun } from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord } from '../state/record';
import './LogEntryForm.css';

type Basis = 'baseline' | 'plan';

/**
 * Adds one run to the pump log. Used for the baseline routine, for days the
 * operator did not reply from the message, and for days with no run at all.
 */
export function LogEntryForm() {
  const { review } = useFarmRecord();
  const trialStart = useAppState((state) => state.periods.trial.start);

  const [date, setDate] = useState(() => todayIso());
  const [minutes, setMinutes] = useState('');
  const [meter, setMeter] = useState('');
  const [note, setNote] = useState('');
  // Until the user picks, a run counts as planned from the first trial day on.
  const [chosenBasis, setChosenBasis] = useState<Basis | null>(null);
  const basis: Basis = chosenBasis ?? (date >= trialStart ? 'plan' : 'baseline');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const actual = Number(minutes);
    if (!date || minutes.trim() === '' || !Number.isFinite(actual) || actual < 0) return;

    const planned = basis === 'plan' ? review.minutes : null;
    const status: RunStatus =
      actual === 0 ? 'missed' : planned === null ? 'logged' : actual === planned ? 'as-planned' : 'changed';
    const meterLitres = meter.trim() === '' ? null : Number(meter);

    logRun({
      date,
      plannedMinutes: planned,
      actualMinutes: actual,
      status,
      meterLitres: meterLitres !== null && Number.isFinite(meterLitres) && meterLitres >= 0 ? meterLitres : null,
      note,
    });
    setMinutes('');
    setMeter('');
    setNote('');
  };

  return (
    <form className="log-form" onSubmit={submit}>
      <label className="field">
        Date of the run
        <input type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
      </label>

      <label className="field">
        Minutes the pump ran
        <input
          type="number"
          inputMode="numeric"
          required
          min={0}
          max={600}
          step={1}
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
        />
        <span className="field__hint">Enter 0 for a day with no run.</span>
      </label>

      <label className="field">
        This run was
        <select value={basis} onChange={(event) => setChosenBasis(event.target.value as Basis)}>
          <option value="baseline">The usual routine, no plan yet</option>
          <option value="plan">Under this week’s message ({review.minutes} min)</option>
        </select>
      </label>

      <label className="field">
        <span>
          Meter reading for the run <span className="field__hint">(litres, optional)</span>
        </span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={meter}
          placeholder="Otherwise runtime × flow"
          onChange={(event) => setMeter(event.target.value)}
        />
      </label>

      <label className="field log-form__note">
        Note
        <input
          type="text"
          value={note}
          maxLength={280}
          placeholder="Valve change, leak, rain, why the time changed"
          onChange={(event) => setNote(event.target.value)}
        />
      </label>

      <button type="submit" className="button log-form__submit">
        Add to the log
      </button>
    </form>
  );
}
