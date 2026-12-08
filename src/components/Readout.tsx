import { formatHeight, formatLitres, formatSigned } from '../model/format';
import {
  lockGuess,
  resetStage,
  revealPlan,
  setReceiptOpen,
  setScenario,
} from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
import './Readout.css';

/** The numbers behind the tank, and the demo's next moves. */
export function Readout() {
  const { review } = useFarmRecord();
  const w = useWaterline();
  const scenario = useAppState((state) => state.scenario);
  const planRevealed = useAppState((state) => state.planRevealed);
  const guesses = useAppState((state) => state.guesses);
  const guessLocked = guesses.includes(w.chosenMinutes);

  return (
    <section className="readout panel" aria-label="Volumes">
      <dl className="readout__rows">
        <div className="readout__row">
          <dt>On the dial</dt>
          <dd className="tabular">
            <strong>{w.chosenMinutes} min</strong>
            <span>{formatLitres(w.chosenLitres)}</span>
          </dd>
        </div>
        <div className="readout__row">
          <dt>Usual run</dt>
          <dd className="tabular">
            <strong>{w.usualMinutes} min</strong>
            <span>{formatLitres(w.usualLitres)}</span>
          </dd>
        </div>
        <div className="readout__row readout__row--difference">
          <dt>Difference</dt>
          <dd className="tabular">
            <strong>{formatSigned(w.differenceMinutes)} min</strong>
            <span>
              {formatLitres(w.slabLitres)}
              {w.slabLitres > 0 && `, ${formatHeight(w.slabHeightM)} tall`}
            </span>
          </dd>
        </div>
      </dl>

      <div className="readout__actions">
        {planRevealed ? (
          <button type="button" className="button button--quiet button--block" onClick={resetStage}>
            Ask the room again
          </button>
        ) : (
          <>
            <button
              type="button"
              className="button button--primary button--block"
              onClick={() => revealPlan(review.minutes)}
            >
              Reveal the farm plan
            </button>
            <button
              type="button"
              className="button button--quiet button--block"
              onClick={lockGuess}
              disabled={guessLocked}
            >
              {guessLocked ? `Guess locked at ${w.chosenMinutes} min` : `Lock in ${w.chosenMinutes} min as a guess`}
            </button>
          </>
        )}

        <button
          type="button"
          className="button button--block"
          onClick={() => setReceiptOpen(true)}
        >
          {w.slabLitres > 0
            ? `Inspect the ${formatLitres(w.slabLitres)} calculation`
            : 'Inspect the calculation'}
          <span aria-hidden="true">›</span>
        </button>

        {scenario === 'measured' ? (
          <button
            type="button"
            className="button button--block"
            onClick={() => setScenario('well-reading-missing')}
          >
            Try a missing well reading <span aria-hidden="true">›</span>
          </button>
        ) : (
          <button type="button" className="button button--block" onClick={() => setScenario('measured')}>
            Back to the measured block <span aria-hidden="true">›</span>
          </button>
        )}
      </div>
    </section>
  );
}
