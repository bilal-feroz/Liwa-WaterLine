import { useEffect, useRef } from 'react';
import { formatDate, formatHeight, formatLitres, formatNumber } from '../model/format';
import { CHECK_LABEL, FLOW_SOURCE_LABEL, RUN_STATUS_LABEL } from '../model/labels';
import { sortRunsNewestFirst } from '../model/pumpLog';
import { setReceiptOpen } from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord, useWaterline } from '../state/record';
import { hrefFor } from '../state/route';
import './Receipt.css';

/**
 * Opens when the slab is tapped: the two runtimes, the flow source and the
 * calculation, followed by the worker's logged decision.
 */
export function Receipt() {
  const open = useAppState((state) => state.receiptOpen);
  const runs = useAppState((state) => state.runs);
  const { block, review } = useFarmRecord();
  const w = useWaterline();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  const close = () => setReceiptOpen(false);
  const latest = sortRunsNewestFirst(runs.filter((run) => run.blockId === block.id))[0];
  const high = Math.max(w.usualMinutes, w.chosenMinutes);
  const low = Math.min(w.usualMinutes, w.chosenMinutes);
  const perPalm = w.slabLitres / block.palms;

  return (
    <dialog
      ref={dialog}
      className="receipt on-paper"
      aria-labelledby="receipt-title"
      onClose={close}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="receipt__sheet">
        <header className="receipt__header">
          <p className="label">The calculation</p>
          <button type="button" className="receipt__close" onClick={close} aria-label="Close">
            ×
          </button>
        </header>

        <h2 id="receipt-title" className="receipt__sum tabular">
          ({high} − {low}) min × {formatNumber(block.flowLpm)} L/min = {formatLitres(w.slabLitres)}
        </h2>

        <dl className="receipt__rows">
          <div>
            <dt>Usual run</dt>
            <dd className="tabular">
              {w.usualMinutes} min, {formatLitres(w.usualLitres)}
            </dd>
          </div>
          <div>
            <dt>On the dial</dt>
            <dd className="tabular">
              {w.chosenMinutes} min, {formatLitres(w.chosenLitres)}
            </dd>
          </div>
          <div>
            <dt>Flow</dt>
            <dd className="tabular">
              {formatNumber(block.flowLpm)} L/min, from a {FLOW_SOURCE_LABEL[block.flowSource]}
              {block.flowCheckedOn ? `, ${formatDate(block.flowCheckedOn, true)}` : ''}
            </dd>
          </div>
          <div>
            <dt>On 1 m²</dt>
            <dd className="tabular">{w.slabLitres > 0 ? `${formatHeight(w.slabHeightM)} tall` : 'No difference'}</dd>
          </div>
          <div>
            <dt>Per palm</dt>
            <dd className="tabular">
              {formatLitres(perPalm, Number.isInteger(perPalm) ? 0 : 1)} per run across {block.palms} palms
            </dd>
          </div>
        </dl>

        <p className="receipt__note">
          The slab is the difference between two schedules. It is not a measured saving.
          {block.synthetic && ' These inputs are synthetic examples.'}
        </p>

        <section className="receipt__section">
          <p className="label">Reviewed plan</p>
          {review.decision === 'hold' ? (
            <>
              <p className="receipt__lead receipt__lead--hold">Hold reduction. Keep {review.minutes} minutes.</p>
              <ul className="receipt__checks">
                {review.blocking.map((check) => (
                  <li key={check}>
                    <strong>{CHECK_LABEL[check].title}.</strong> {CHECK_LABEL[check].detail}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="receipt__lead">
              {review.minutes} minutes per run, from {formatNumber(review.usualMinutes)} usual.
            </p>
          )}
          <a className="more-link" href={hrefFor('minutes')} onClick={close}>
            Where the minutes come from <span aria-hidden="true">›</span>
          </a>
        </section>

        <section className="receipt__section">
          <p className="label">Field replay</p>
          {latest ? (
            <p className="receipt__lead">
              {formatDate(latest.date, true)}: {RUN_STATUS_LABEL[latest.status].toLowerCase()},{' '}
              {latest.actualMinutes} min
              {latest.plannedMinutes !== null && ` against ${latest.plannedMinutes} planned`}.
              {latest.synthetic && ' Synthetic example entry.'}
            </p>
          ) : (
            <p className="receipt__lead">No run has been logged for this block yet.</p>
          )}
          <a className="more-link" href={hrefFor('log')} onClick={close}>
            Open the pump log <span aria-hidden="true">›</span>
          </a>
        </section>
      </div>
    </dialog>
  );
}
