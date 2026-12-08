import { useRef } from 'react';
import { formatLitres, formatNumber } from '../model/format';
import { palmShareLitres, runLitres } from '../model/volume';
import { useAppState } from '../state/appState';
import { runPump, stopPump } from '../state/pump';
import { dialMax, useFarmRecord } from '../state/record';
import { cancelRun, isPumping, MINUTES_PER_SECOND } from '../state/runClock';
import { useRun, useRunFrame } from '../state/useRun';
import './RunBar.css';

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const STATUS = {
  idle: '',
  priming: 'Filling the pipes',
  running: 'Pump running',
  done: 'Pump off',
} as const;

/**
 * The run as it plays: the minute on the timer, the litres through the pump
 * and each palm's equal share of them, counted at the pump's own rate. It is
 * a time-lapse and says so. Drawn only while there is a run to read.
 */
export function RunBar() {
  const { block, review } = useFarmRecord();
  const planRevealed = useAppState((state) => state.planRevealed);
  const run = useRun();
  const pumping = isPumping(run);

  const max = dialMax(block.usualMinutes);
  const percent = (minutes: number) => `${clamp01(minutes / max) * 100}%`;

  const minute = useRef<HTMLSpanElement>(null);
  const litres = useRef<HTMLElement>(null);
  const share = useRef<HTMLElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);

  // The counters move every frame, so they are written straight to the page.
  useRunFrame((now) => {
    const pumped = runLitres(now.minute, block.flowLpm);
    if (minute.current) minute.current.textContent = formatNumber(Math.floor(now.minute));
    if (litres.current) litres.current.textContent = formatLitres(pumped);
    if (share.current) share.current.textContent = formatLitres(palmShareLitres(pumped, Math.max(block.palms, 1)));
    if (fill.current) {
      fill.current.style.transform = `scaleX(${clamp01(Math.min(now.minute, block.usualMinutes) / max)})`;
    }
    if (over.current) {
      const past = (now.minute - block.usualMinutes) / (max - block.usualMinutes);
      over.current.style.transform = `scaleX(${clamp01(past)})`;
    }
  });

  const finished = runLitres(run.minute, block.flowLpm);
  const said =
    run.phase === 'idle'
      ? ''
      : pumping
        ? `Pump running for ${run.target} minutes.`
        : `Pump off after ${run.minute} minutes: ${formatLitres(finished)} pumped, ${formatLitres(
            palmShareLitres(finished, Math.max(block.palms, 1)),
          )} for each palm.`;

  return (
    <>
      <p className="visually-hidden" role="status">
        {said}
      </p>

      {run.phase !== 'idle' && (
        <section className={`run-bar panel is-${run.phase}`} aria-label="Pump run">
          <div className="run-bar__row">
            <div className="run-bar__cell run-bar__status">
              <span className="run-bar__lamp" aria-hidden="true" />
              <span className="run-bar__words">
                <strong>{STATUS[run.phase]}</strong>
                <small>Time-lapse ×{MINUTES_PER_SECOND * 60}</small>
              </span>
            </div>

            <div className="run-bar__cell run-bar__figure">
              {pumping ? (
                <strong key="live">
                  <span ref={minute} /> of {run.target} min
                </strong>
              ) : (
                <strong key="rest">{run.minute} min</strong>
              )}
              <small>{pumping ? 'on the timer' : 'the pump ran'}</small>
            </div>

            <div className="run-bar__cell run-bar__figure">
              <strong ref={litres} />
              <small>pumped</small>
            </div>

            <div className="run-bar__cell run-bar__figure">
              <strong ref={share} />
              <small>share per palm</small>
            </div>

            <div className="run-bar__actions">
              {pumping ? (
                <button type="button" className="button run-bar__stop" onClick={stopPump}>
                  Stop here
                </button>
              ) : (
                <>
                  <button type="button" className="button button--primary" onClick={runPump}>
                    Run again
                  </button>
                  <button type="button" className="button button--quiet" onClick={cancelRun}>
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          {/* The dial laid flat: where this run is, against the usual run and the plan. */}
          <div className="run-bar__track" aria-hidden="true">
            <div className="run-bar__groove">
              <div ref={fill} className="run-bar__fill" />
              <div
                ref={over}
                className="run-bar__over"
                style={{ left: percent(block.usualMinutes), right: 0 }}
              />
            </div>
            <span className="run-bar__end" style={{ left: percent(run.target) }} />
            <span className="run-bar__mark run-bar__mark--usual" style={{ left: percent(block.usualMinutes) }} />
            {planRevealed && (
              <span
                className={`run-bar__mark run-bar__mark--plan${review.decision === 'hold' ? ' is-hold' : ''}`}
                style={{ left: percent(review.minutes) }}
              />
            )}
          </div>
        </section>
      )}
    </>
  );
}
