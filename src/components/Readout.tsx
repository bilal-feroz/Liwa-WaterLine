import { formatHeight, formatLitres, formatSigned } from '../model/format';
import { columnHeightM } from '../model/volume';
import {
  lockGuess,
  resetStage,
  revealPlan,
  setReceiptOpen,
  setScenario,
} from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
import { Count } from './Count';
import './Readout.css';

// How a number on its way is written. A count passes through fractions; a meter does not show them.
const asMinutes = (minutes: number) => `${Math.round(minutes)} min`;
const asSignedMinutes = (minutes: number) => `${formatSigned(Math.round(minutes))} min`;
const asLitres = (litres: number) => formatLitres(Math.round(litres));
/** The slab's volume, and how tall that stands on the tank's one square metre. */
const asSlab = (litres: number) => {
  const whole = Math.round(litres);
  return whole > 0 ? `${formatLitres(whole)}, ${formatHeight(columnHeightM(whole))} tall` : formatLitres(whole);
};

/** The numbers behind the tank, and the demo's next moves. */
export function Readout() {
  const { review } = useFarmRecord();
  const w = useWaterline();
  const scenario = useAppState((state) => state.scenario);
  const planRevealed = useAppState((state) => state.planRevealed);
  const guesses = useAppState((state) => state.guesses);
  // While the dial is held the numbers keep up with the hand; otherwise they run to a new value.
  const held = useAppState((state) => state.dragging);
  const guessLocked = guesses.includes(w.chosenMinutes);

  return (
    <section className="readout panel" aria-label="Volumes">
      <dl className="readout__rows">
        <div className="readout__row">
          <dt>On the dial</dt>
          <dd className="tabular">
            <strong>
              <Count value={w.chosenMinutes} format={asMinutes} snap={held} />
            </strong>
            <span>
              <Count value={w.chosenLitres} format={asLitres} snap={held} />
            </span>
          </dd>
        </div>
        <div className="readout__row">
          <dt>Usual run</dt>
          <dd className="tabular">
            <strong>
              <Count value={w.usualMinutes} format={asMinutes} />
            </strong>
            <span>
              <Count value={w.usualLitres} format={asLitres} />
            </span>
          </dd>
        </div>
        <div className="readout__row readout__row--difference">
          <dt>Difference</dt>
          <dd className="tabular">
            <strong>
              <Count value={w.differenceMinutes} format={asSignedMinutes} snap={held} />
            </strong>
            <span>
              <Count value={w.slabLitres} format={asSlab} snap={held} />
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
