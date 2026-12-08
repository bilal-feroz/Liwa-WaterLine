import { resetOrbit } from '../scene/orbit';
import { SHOT_LABELS, SHOT_ORDER } from '../scene/shots';
import { setShot } from '../state/actions';
import { useAppState } from '../state/appState';
import './ShotBar.css';

/**
 * Picks one of the exhibit's shots. The view can be turned by hand from any
 * of them, and pressing a shot again puts the camera back where it was framed.
 */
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
          onClick={() => {
            resetOrbit();
            setShot(id);
          }}
        >
          <span className="shot-bar__step">0{index + 1}</span>
          {SHOT_LABELS[id]}
        </button>
      ))}
    </div>
  );
}
