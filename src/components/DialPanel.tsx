import { endDrag, setDial, startDrag } from '../state/actions';
import { useAppState } from '../state/appState';
import { dialMax, useFarmRecord } from '../state/record';
import { Dial } from './Dial';
import './DialPanel.css';

/** The judge's control: the dial, and a plain slider that does the same job. */
export function DialPanel() {
  const { block, review } = useFarmRecord();
  const minutes = useAppState((state) => state.dialMinutes);
  const planRevealed = useAppState((state) => state.planRevealed);
  const max = dialMax(block.usualMinutes);

  return (
    <section className="dial-panel panel" aria-label="Pump runtime">
      <p className="label">Pump dial</p>
      <Dial
        value={minutes}
        max={max}
        usual={block.usualMinutes}
        plan={planRevealed ? review.minutes : null}
        hold={review.decision === 'hold'}
        onChange={setDial}
        onDragStart={startDrag}
        onDragEnd={endDrag}
      />
      <p className="dial-panel__hint">Drag to change runtime</p>

      <label className="dial-panel__slider">
        <span className="visually-hidden">Runtime in minutes</span>
        <input
          type="range"
          min={0}
          max={max}
          step={1}
          value={minutes}
          onChange={(event) => setDial(Number(event.target.value))}
          onPointerDown={startDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onBlur={endDrag}
        />
      </label>

      <ul className="dial-panel__key">
        <li>
          <span className="dial-panel__dot dial-panel__dot--usual" />
          Usual run, {block.usualMinutes} min
        </li>
        {planRevealed && (
          <li>
            <span
              className={`dial-panel__dot dial-panel__dot--plan${review.decision === 'hold' ? ' is-hold' : ''}`}
            />
            {review.decision === 'hold' ? 'On hold' : 'Farm plan'}, {review.minutes} min
          </li>
        )}
      </ul>
    </section>
  );
}
