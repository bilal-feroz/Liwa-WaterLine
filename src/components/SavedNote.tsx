import { useState } from 'react';
import { forgetEverything } from '../state/actions';
import { isSaving } from '../state/persist';
import './SavedNote.css';

/**
 * Says where the record lives and lets the owner remove it. Clearing asks
 * twice, because it also removes the pump log.
 */
export function SavedNote() {
  const [confirming, setConfirming] = useState(false);

  if (!isSaving()) {
    return (
      <p className="saved-note">
        This browser is not keeping the record between visits. Download the log before closing the
        page.
      </p>
    );
  }

  return (
    <div className="saved-note">
      <p>
        The block record and pump log are kept in this browser only. Download the log to share it.
      </p>
      {confirming ? (
        <div className="saved-note__actions" role="group" aria-label="Clear the saved record">
          <span>This removes the block record and every logged run.</span>
          <button
            type="button"
            className="button button--quiet"
            onClick={() => {
              forgetEverything();
              setConfirming(false);
            }}
          >
            Yes, clear it
          </button>
          <button type="button" className="button button--quiet" onClick={() => setConfirming(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <button type="button" className="more-link" onClick={() => setConfirming(true)}>
          Clear everything saved here
        </button>
      )}
    </div>
  );
}
