import { SHOT_LABELS, SHOT_ORDER } from '../scene/shots';
import { setShot } from '../state/actions';
import { useAppState } from '../state/appState';
import './ShotBar.css';

/** Picks one of the three fixed camera moves. */
export function ShotBar() {
  const shot = useAppState((state) => state.shot);

  return (
    <div className="shot-bar" role="group" aria-label="Camera">
      {SHOT_ORDER.map((id, index) => (
        <button
          key={id}
          type="button"
          className="shot-bar__button"
          aria-pressed={shot === id}
          onClick={() => setShot(id)}
        >
          <span className="shot-bar__step">0{index + 1}</span>
          {SHOT_LABELS[id]}
        </button>
      ))}
    </div>
  );
}
