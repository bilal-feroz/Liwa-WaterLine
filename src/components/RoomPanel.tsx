import { useEffect, useMemo, useRef, useState } from 'react';
import { joinUrl, reachableByPhones } from '../remote/joinUrl';
import { closeRoom, openRoom } from '../remote/room';
import { formatRoomCode } from '../remote/roomCode';
import { tallyVotes } from '../remote/votes';
import { setVotingOpen } from '../state/actions';
import { useAppState } from '../state/appState';
import { dialMax, useFarmRecord } from '../state/record';
import { QrCode } from './QrCode';
import { VoteStrip } from './VoteStrip';
import './RoomPanel.css';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The QR code at a size the back row can scan. */
function LargeCode({ url, code, onClose }: { url: string; code: string; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="room-code"
      aria-label="Join the room"
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === dialog.current) dialog.current?.close();
      }}
    >
      <div className="room-code__sheet">
        <p className="room-code__title">Scan to send your guess</p>
        <QrCode className="room-code__qr" value={url} label="QR code that opens the guessing page" />
        <p className="room-code__code tabular">{formatRoomCode(code)}</p>
        <button type="button" className="button" onClick={() => dialog.current?.close()}>
          Back to the stage
        </button>
      </div>
    </dialog>
  );
}

/**
 * Opens the room from the stage: phones scan a code and send one guess each,
 * and one paired phone can drive the dial, the camera and the reveal.
 */
export function RoomPanel() {
  const room = useAppState((state) => state.room);
  const planRevealed = useAppState((state) => state.planRevealed);
  const { block, review } = useFarmRecord();
  const [expanded, setExpanded] = useState(false);
  const [pairing, setPairing] = useState(false);
  const [large, setLarge] = useState(false);

  const tally = useMemo(() => tallyVotes(room.votes), [room.votes]);

  // Once the presenter's phone is in, put the audience code back on screen.
  useEffect(() => {
    if (room.presenters > 0) setPairing(false);
  }, [room.presenters]);

  const open = room.status === 'open' && room.code !== null;
  const summary = open
    ? `Room ${formatRoomCode(room.code!)} · ${count(tally.count, 'guess', 'guesses')}`
    : room.status === 'opening'
      ? 'Opening the room'
      : 'Invite the room';

  if (!expanded) {
    return (
      <button type="button" className="room-pill" onClick={() => setExpanded(true)} aria-expanded="false">
        <span className={open ? 'room-pill__dot is-live' : 'room-pill__dot'} aria-hidden="true" />
        {summary}
      </button>
    );
  }

  const audienceUrl = open ? joinUrl(window.location, room.code!) : '';
  const presenterUrl = open ? joinUrl(window.location, room.code!, room.controlKey) : '';
  const local = !reachableByPhones(window.location.hostname);

  return (
    <section className="room panel" aria-label="The room">
      <header className="room__header">
        <p className="label">The room</p>
        <button type="button" className="room__close" onClick={() => setExpanded(false)} aria-label="Hide the room panel">
          ×
        </button>
      </header>

      {room.status === 'off' && (
        <>
          <p className="room__text">
            Phones scan a code and send one guess each. One paired phone can turn this dial.
          </p>
          <button type="button" className="button button--primary button--block" onClick={() => void openRoom()}>
            Open the room
          </button>
        </>
      )}

      {room.status === 'opening' && (
        <p className="room__text" role="status">
          Opening the room.
        </p>
      )}

      {open && (
        <>
          <div className="room__join">
            <button
              type="button"
              className="room__qr"
              onClick={() => !pairing && setLarge(true)}
              aria-label={pairing ? 'Presenter pairing code' : 'Show the code large'}
              disabled={pairing}
            >
              <QrCode
                value={pairing ? presenterUrl : audienceUrl}
                label={pairing ? 'QR code that pairs the presenter phone' : 'QR code that opens the guessing page'}
              />
            </button>
            <div className="room__facts">
              {pairing ? (
                <p className="room__warn">Presenter code. Scan it before it goes on the projector.</p>
              ) : (
                <>
                  <p className="room__code tabular">{formatRoomCode(room.code!)}</p>
                  <p className="room__text">
                    {count(room.phones, 'phone', 'phones')} · {count(tally.count, 'guess', 'guesses')}
                  </p>
                  <button type="button" className="more-link" onClick={() => setLarge(true)}>
                    Show it large
                  </button>
                </>
              )}
            </div>
          </div>

          {local && (
            <p className="room__warn">
              This page is served from this laptop only, so phones cannot open it. Use the deployed
              site, or a second window of this browser.
            </p>
          )}
          {room.notice && <p className="room__warn">{room.notice}</p>}

          <VoteStrip
            tally={tally}
            dialMax={dialMax(block.usualMinutes)}
            usualMinutes={block.usualMinutes}
            planMinutes={planRevealed ? review.minutes : null}
          />
          <p className="room__text" aria-live="polite">
            {tally.median === null
              ? 'No guesses yet.'
              : `Middle guess ${tally.median} min, from ${tally.lowest} to ${tally.highest}.`}
            {planRevealed && tally.median !== null && ` Plan: ${review.minutes} min.`}
          </p>

          <div className="room__actions">
            <button
              type="button"
              className="button button--quiet"
              onClick={() => setVotingOpen(!room.votingOpen)}
              disabled={planRevealed}
            >
              {room.votingOpen && !planRevealed ? 'Close voting' : planRevealed ? 'Voting closed' : 'Reopen voting'}
            </button>
            <button type="button" className="button button--quiet" onClick={() => setPairing((on) => !on)}>
              {pairing ? 'Back to room code' : room.presenters > 0 ? 'Phone paired' : 'Pair my phone'}
            </button>
          </div>
          <button type="button" className="more-link room__end" onClick={closeRoom}>
            Close the room
          </button>

          {large && <LargeCode url={audienceUrl} code={room.code!} onClose={() => setLarge(false)} />}
        </>
      )}
    </section>
  );
}
