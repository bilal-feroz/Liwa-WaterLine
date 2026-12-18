import { useEffect, useMemo, useState } from 'react';
import { LANGS, langInfo, type Lang } from '../i18n/lang';
import { RUN_PHRASES } from '../i18n/runPhrases';
import { holdScreenAwake, primeAlarm, soundAlarm } from '../lib/alarm';
import { pickVoice, speak, stopSpeaking, useVoices } from '../lib/speech';
import { buildWeeklyMessage, whatsAppLink } from '../model/message';
import type { PumpRun } from '../model/pumpLog';
import { runReportText } from '../model/runReport';
import {
  clock,
  minutesRan,
  progress,
  readTimer,
  remainingMs,
  runStatus,
  type RunTimer,
} from '../model/runTimer';
import { logRun, removeRun, setLang } from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord } from '../state/record';
import { hrefFor } from '../state/route';
import './RunView.css';

const TIMER_KEY = 'liwa-waterline:run-timer';

function loadTimer(): RunTimer | null {
  try {
    const raw = window.localStorage.getItem(TIMER_KEY);
    return raw ? readTimer(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveTimer(timer: RunTimer | null): void {
  try {
    if (timer) window.localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
    else window.localStorage.removeItem(TIMER_KEY);
  } catch {
    // Private mode: the timer still runs while the page stays open.
  }
}

type Phase = 'ready' | 'running' | 'close' | 'ask' | 'done';

const RING_RADIUS = 104;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * The operator's page, opened from the weekly WhatsApp message. It speaks
 * first and keeps text short. Start when the water opens; the phone calls out
 * when to close it, then asks whether the water reached every palm, and the
 * answer goes into the pump log.
 */
export function RunView() {
  const { block, plan, review } = useFarmRecord();
  const lang = useAppState((state) => state.lang);
  const info = langInfo(lang);
  const words = RUN_PHRASES[lang];
  const message = useMemo(
    () => buildWeeklyMessage({ block, plan, review, lang }),
    [block, plan, review, lang],
  );

  const voices = useVoices();
  const voice = pickVoice(voices, info.speech);
  const [speaking, setSpeaking] = useState(false);

  const [timer, setTimer] = useState<RunTimer | null>(loadTimer);
  const [closedAt, setClosedAt] = useState<number | null>(null);
  const [logged, setLogged] = useState<PumpRun | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // The result, ready to send to the owner, so a reply of 1 or 2 is not the only proof.
  const reportLink = useMemo(() => {
    if (!logged) return null;
    const messageFor = (code: Lang) => buildWeeklyMessage({ block, plan, review, lang: code });
    return whatsAppLink(runReportText(logged, messageFor, lang));
  }, [logged, block, plan, review, lang]);

  const left = timer ? remainingMs(timer, now) : 0;
  const phase: Phase = logged
    ? 'done'
    : !timer
      ? 'ready'
      : closedAt !== null
        ? 'ask'
        : left > 0
          ? 'running'
          : 'close';

  const say = (text: string) => {
    if (!voice) return;
    setSpeaking(true);
    speak(text, voice, () => setSpeaking(false));
  };

  // Tick while the water runs. The time left comes from the start time.
  useEffect(() => {
    if (!timer || closedAt !== null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer, closedAt]);

  // Keep the screen on while the water runs.
  useEffect(() => {
    if (phase !== 'running') return;
    let release = () => undefined as void;
    let cancelled = false;
    void holdScreenAwake().then((stop) => {
      if (cancelled) stop();
      else release = stop;
    });
    return () => {
      cancelled = true;
      release();
    };
  }, [phase]);

  // Time is up: say it, beep and buzz until the operator answers.
  useEffect(() => {
    if (phase !== 'close') return;
    const stopAlarm = soundAlarm();
    if (voice) speak(words.closeNow, voice, () => undefined);
    return () => {
      stopAlarm();
      stopSpeaking();
    };
  }, [phase, voice, words.closeNow]);

  // Ask the question out loud as well as on screen.
  useEffect(() => {
    if (phase !== 'ask' || !voice) return;
    speak(words.reachedQuestion, voice, () => undefined);
    return stopSpeaking;
  }, [phase, voice, words.reachedQuestion]);

  // Stop talking when the language changes or the page goes away.
  useEffect(() => {
    setSpeaking(false);
    return stopSpeaking;
  }, [lang]);

  const toggleListen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      say(message.spoken);
    }
  };

  const start = () => {
    primeAlarm();
    stopSpeaking();
    setSpeaking(false);
    const next = { startedAt: Date.now(), minutes: review.minutes };
    saveTimer(next);
    setTimer(next);
    setNow(next.startedAt);
  };

  const close = () => {
    if (!timer) return;
    const at = Date.now();
    if (minutesRan(timer, at) === 0) {
      // Pressed by mistake: nothing ran, so nothing is logged.
      saveTimer(null);
      setTimer(null);
      return;
    }
    setClosedAt(at);
  };

  const answer = (reachedAll: boolean) => {
    if (!timer || closedAt === null) return;
    const actual = minutesRan(timer, closedAt);
    setLogged(
      logRun({
        plannedMinutes: timer.minutes,
        actualMinutes: actual,
        status: runStatus(timer.minutes, actual),
        reachedAll,
        note: reachedAll ? '' : 'Operator: some palms stayed dry.',
      }),
    );
    saveTimer(null);
    setTimer(null);
    setClosedAt(null);
  };

  const undo = () => {
    if (logged) removeRun(logged.id);
    setLogged(null);
  };

  const hold = message.decision === 'hold';

  return (
    <main className={`run on-ink run--${phase}`} dir={info.dir} lang={lang}>
      <header className="run__top">
        <a className="run__brand" href={hrefFor('message')} dir="ltr" lang="en">
          Liwa Waterline
        </a>
        <div className="run__langs" role="group" aria-label="Language">
          {LANGS.map((option) => (
            <button
              key={option.code}
              type="button"
              lang={option.code}
              className="run__lang"
              aria-pressed={lang === option.code}
              disabled={phase === 'running' || phase === 'close'}
              onClick={() => setLang(option.code)}
            >
              {option.nativeLabel}
            </button>
          ))}
        </div>
      </header>

      {phase === 'ready' && (
        <section className="run__panel" aria-label={message.heading}>
          <p className="run__block">{message.heading}</p>

          <button
            type="button"
            className="run__listen"
            onClick={toggleListen}
            disabled={!voice}
            aria-pressed={speaking}
          >
            <span className="run__listen-icon" aria-hidden="true">
              {speaking ? '■' : '▶'}
            </span>
            <span>{speaking ? words.stopListening : words.listen}</span>
          </button>
          {!voice && <p className="run__note">{words.noVoice}</p>}

          <div className={`run__plan${hold ? ' is-hold' : ''}`}>
            <p className="run__kicker">{message.kicker}</p>
            <p className="run__minutes">
              <span className="tabular" dir="ltr">
                {review.minutes}
              </span>{' '}
              <span className="run__unit">{words.minutesUnit}</span>
            </p>
          </div>

          <button type="button" className="run__go" onClick={start}>
            {words.start}
          </button>
          <p className="run__hint">{words.startHint}</p>

          <details className="run__details">
            <summary>{words.readMessage}</summary>
            <p>{message.week}</p>
            <p>{message.body}</p>
          </details>
        </section>
      )}

      {phase === 'running' && timer && (
        <section className="run__panel" aria-live="polite">
          <p className="run__kicker">{words.waterOn}</p>
          <div className="run__ring">
            <svg viewBox="0 0 240 240" aria-hidden="true">
              <circle className="run__ring-track" cx="120" cy="120" r={RING_RADIUS} />
              <circle
                className="run__ring-left"
                cx="120"
                cy="120"
                r={RING_RADIUS}
                strokeDasharray={RING_LENGTH}
                strokeDashoffset={RING_LENGTH * progress(timer, now)}
              />
            </svg>
            <p className="run__clock">
              <span className="tabular" dir="ltr">
                {clock(left)}
              </span>
              <span className="run__unit">{words.left}</span>
            </p>
          </div>
          <button type="button" className="run__stop" onClick={close}>
            {words.stopNow}
          </button>
          <p className="run__note">{words.keepOpen}</p>
        </section>
      )}

      {phase === 'close' && (
        <section className="run__panel run__alarm" role="alert">
          <p className="run__alarm-title">{words.closeNow}</p>
          <button type="button" className="run__go" onClick={close}>
            ✓ {words.closed}
          </button>
        </section>
      )}

      {phase === 'ask' && (
        <section className="run__panel">
          <p className="run__question">{words.reachedQuestion}</p>
          <div className="run__answers">
            <button type="button" className="run__answer run__answer--yes" onClick={() => answer(true)}>
              <span aria-hidden="true">✓</span> {words.yes}
            </button>
            <button type="button" className="run__answer run__answer--no" onClick={() => answer(false)}>
              <span aria-hidden="true">✗</span> {words.no}
            </button>
          </div>
        </section>
      )}

      {phase === 'done' && logged && (
        <section className="run__panel" role="status">
          <p className="run__question">{words.saved}</p>
          <p className="run__block">{words.ran(logged.actualMinutes)}</p>
          {reportLink && (
            <a className="run__go run__tell" href={reportLink} target="_blank" rel="noreferrer">
              {words.tellOwner}
            </a>
          )}
          <p className="run__hint">{words.tellOwnerHint}</p>
          <div className="run__answers">
            <button type="button" className="run__stop" onClick={() => setLogged(null)}>
              {words.again}
            </button>
            <button type="button" className="run__stop" onClick={undo}>
              {words.undo}
            </button>
          </div>
        </section>
      )}

      <p className="run__foot" dir="ltr" lang="en">
        {block.synthetic ? 'Example block, not a farm measurement' : 'Pilot block'}
        {lang !== 'en' ? ` · Draft ${info.label} wording, to be checked by a native speaker` : ''}
      </p>
    </main>
  );
}
