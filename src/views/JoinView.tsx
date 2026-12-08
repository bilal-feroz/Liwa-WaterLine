import { useEffect, useState, type FormEvent } from 'react';
import { formatLitres } from '../model/format';
import { readJoinParams } from '../remote/joinUrl';
import type { StageSnapshot } from '../remote/protocol';
import { formatRoomCode, isRoomCode, normaliseRoomCode } from '../remote/roomCode';
import { usePhone, type Phone } from '../remote/usePhone';
import { SHOT_LABELS, SHOT_ORDER } from '../scene/shots';
import './JoinView.css';

function CodeForm({ onJoin, initial = '' }: { onJoin(code: string): void; initial?: string }) {
  const [text, setText] = useState(initial);
  const code = normaliseRoomCode(text);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isRoomCode(code)) onJoin(code);
  };

  return (
    <form className="join__code" onSubmit={submit}>
      <label className="join__field">
        <span className="label">Room code on the screen</span>
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="K7Q M2P"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={9}
        />
      </label>
      <button type="submit" className="button button--primary button--block" disabled={!isRoomCode(code)}>
        Join the room
      </button>
    </form>
  );
}

function PlanResult({ stage, voted }: { stage: StageSnapshot; voted: number | null }) {
  const plan = stage.planMinutes ?? stage.usualMinutes;
  const apart = voted === null ? null : voted - plan;

  return (
    <section className="join__card" aria-live="polite">
      <p className={stage.hold ? 'label join__label--hold' : 'label'}>
        {stage.hold ? 'Reduction on hold' : 'The farm plan'}
      </p>
      <h1>
        {stage.hold
          ? `Well reading missing. ${stage.blockName} keeps its usual ${plan} minutes.`
          : `The farm plan stops at ${plan} minutes.`}
      </h1>
      {apart !== null && (
        <p className="join__sub">
          You guessed {voted} min.{' '}
          {apart === 0
            ? 'That is the plan.'
            : `That is ${Math.abs(apart)} min ${apart < 0 ? 'under' : 'over'} the plan, or ${formatLitres(Math.abs(apart) * stage.flowLpm)} ${apart < 0 ? 'less' : 'more'} per run.`}
        </p>
      )}
      <p className="join__note">
        Worked out from the block’s canopy, the week’s weather and the valve’s flow. Look at the
        screen for the water behind it.
      </p>
    </section>
  );
}

function Voter({ phone, stage }: { phone: Phone; stage: StageSnapshot }) {
  const [minutes, setMinutes] = useState(phone.voted ?? stage.usualMinutes);

  // A reloaded phone gets its earlier guess back from the stage.
  useEffect(() => {
    if (phone.voted !== null) setMinutes(phone.voted);
  }, [phone.voted]);

  if (stage.planRevealed) return <PlanResult stage={stage} voted={phone.voted} />;

  const guess = Math.min(minutes, stage.dialMax);
  const sent = phone.voted === guess;

  return (
    <section className="join__card">
      <p className="label">Your guess</p>
      <h1>
        {stage.blockName} usually runs for {stage.usualMinutes} minutes. Where would you stop it?
      </h1>

      <p className="join__figure tabular">
        <strong>{guess} min</strong>
        <span>{formatLitres(guess * stage.flowLpm)} per run</span>
      </p>

      <label className="join__slider">
        <span className="visually-hidden">Runtime in minutes</span>
        <input
          type="range"
          min={0}
          max={stage.dialMax}
          step={1}
          value={guess}
          disabled={!stage.votingOpen}
          onChange={(event) => setMinutes(Number(event.target.value))}
        />
        <span className="join__scale tabular" aria-hidden="true">
          <span>0</span>
          <span>{stage.dialMax} min</span>
        </span>
      </label>

      {stage.votingOpen ? (
        <button
          type="button"
          className="button button--primary button--block"
          disabled={sent}
          onClick={() => phone.send({ t: 'vote', minutes: guess })}
        >
          {sent ? `Sent: ${guess} min` : phone.voted === null ? 'Send my guess' : `Change my guess to ${guess} min`}
        </button>
      ) : (
        <p className="join__sub">Voting is closed. Watch the screen.</p>
      )}

      <p className="join__note" aria-live="polite">
        {stage.voteCount === 1 ? '1 guess' : `${stage.voteCount} guesses`} in the room. Yours is
        anonymous: no name, no account.
      </p>
    </section>
  );
}

function Presenter({ phone, stage }: { phone: Phone; stage: StageSnapshot }) {
  // While a finger is on the slider the phone leads; otherwise it follows the stage.
  const [held, setHeld] = useState<number | null>(null);
  const minutes = held ?? stage.dialMinutes;

  const release = () => {
    if (held === null) return;
    phone.send({ t: 'dial', minutes: held, held: false });
    setHeld(null);
  };

  return (
    <section className="join__card">
      <p className="label">Presenter phone</p>
      <h1>
        {stage.planRevealed
          ? stage.hold
            ? `On hold: ${stage.blockName} keeps ${stage.planMinutes} minutes.`
            : `The plan is out: ${stage.planMinutes} minutes.`
          : `${stage.blockName}: turn the dial on the stage.`}
      </h1>

      <p className="join__figure tabular">
        <strong>{minutes} min</strong>
        <span>{formatLitres(minutes * stage.flowLpm)} per run</span>
      </p>

      <label className="join__slider">
        <span className="visually-hidden">Stage dial, minutes</span>
        <input
          type="range"
          min={0}
          max={stage.dialMax}
          step={1}
          value={minutes}
          onChange={(event) => {
            const next = Number(event.target.value);
            setHeld(next);
            phone.send({ t: 'dial', minutes: next, held: true });
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyUp={release}
          onBlur={release}
        />
        <span className="join__scale tabular" aria-hidden="true">
          <span>0</span>
          <span>usual {stage.usualMinutes}</span>
          <span>{stage.dialMax} min</span>
        </span>
      </label>

      <button
        type="button"
        className={`button button--block${stage.pumping ? ' join__stop' : ''}`}
        disabled={!stage.pumping && minutes === 0}
        onClick={() => phone.send({ t: 'pump', on: !stage.pumping })}
      >
        {stage.pumping ? 'Stop the pump here' : `Run the pump for ${minutes} min`}
      </button>

      <div className="join__shots" role="group" aria-label="Camera">
        {SHOT_ORDER.map((shot) => (
          <button
            key={shot}
            type="button"
            className="button button--quiet"
            aria-pressed={stage.shot === shot}
            onClick={() => phone.send({ t: 'shot', shot })}
          >
            {SHOT_LABELS[shot]}
          </button>
        ))}
      </div>

      {stage.planRevealed ? (
        <button type="button" className="button button--block" onClick={() => phone.send({ t: 'again' })}>
          Ask the room again
        </button>
      ) : (
        <button
          type="button"
          className="button button--primary button--block"
          onClick={() => phone.send({ t: 'reveal' })}
        >
          Reveal the farm plan
        </button>
      )}

      {!stage.planRevealed && (
        <button
          type="button"
          className="button button--quiet button--block"
          onClick={() => phone.send({ t: 'voting', open: !stage.votingOpen })}
        >
          {stage.votingOpen ? 'Close voting' : 'Reopen voting'}
        </button>
      )}

      <p className="join__note" aria-live="polite">
        {stage.voteCount === 1 ? '1 guess' : `${stage.voteCount} guesses`} in from the room.
      </p>
    </section>
  );
}

/** The page a phone opens from the QR code on the stage. */
export function JoinView() {
  const [params] = useState(() => readJoinParams(window.location.search));
  const [code, setCode] = useState(params.code);
  const [attempt, setAttempt] = useState(0);
  const phone = usePhone(code, params.key, attempt);
  const { status, stage, role } = phone;

  return (
    <main className="join on-ink">
      <header className="join__header">
        <span className="join__brand">Liwa Waterline</span>
        {code && <span className="join__room tabular">Room {formatRoomCode(code)}</span>}
      </header>

      {!code && (
        <section className="join__card">
          <p className="label">Join the room</p>
          <h1>What do ten extra minutes at the pump look like?</h1>
          <p className="join__sub">Type the code shown on the big screen to send your guess.</p>
          <CodeForm onJoin={setCode} />
        </section>
      )}

      {code && status === 'failed' && (
        <section className="join__card" role="alert">
          <p className="label join__label--hold">No stage found</p>
          <h1>Nothing answered for {formatRoomCode(code)}.</h1>
          <p className="join__sub">
            Check the code on the screen. The room only exists while the presenter’s window is open.
          </p>
          <button type="button" className="button button--block" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
          <CodeForm onJoin={setCode} />
        </section>
      )}

      {code && status === 'closed' && (
        <section className="join__card">
          <p className="label">Room closed</p>
          <h1>The presenter closed the room.</h1>
          <p className="join__sub">Thanks for guessing.</p>
        </section>
      )}

      {code && (status === 'connecting' || status === 'lost' || (status === 'connected' && !stage)) && (
        <section className="join__card" role="status">
          <p className="label">{status === 'lost' ? 'Lost the stage' : 'Joining'}</p>
          <h1>{status === 'lost' ? 'Trying to reach the stage again.' : 'Looking for the stage.'}</h1>
        </section>
      )}

      {code && status === 'connected' && stage && role === 'presenter' && (
        <Presenter phone={phone} stage={stage} />
      )}
      {code && status === 'connected' && stage && role === 'voter' && <Voter phone={phone} stage={stage} />}
    </main>
  );
}
