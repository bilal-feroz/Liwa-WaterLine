import { useMemo, useState } from 'react';
import { MessagePreview } from '../components/MessagePreview';
import { RunReply } from '../components/RunReply';
import { LANGS, langInfo } from '../i18n/lang';
import { buildWeeklyMessage, whatsAppLink, withRunLink } from '../model/message';
import type { PumpRun } from '../model/pumpLog';
import { logRun, setLang } from '../state/actions';
import { useAppState } from '../state/appState';
import { useFarmRecord } from '../state/record';
import { hrefFor } from '../state/route';
import './MessageView.css';

const STEPS = [
  {
    title: 'At the farm gate',
    text: 'With the owner, map one valve-controlled block. Count the palms, check spacing and flow, record the usual runs, and note the well salinity and drainage.',
  },
  {
    title: 'Before the first run',
    text: 'Explain the first weekly message in person. It gives the block, days, minutes per run and litres per palm. Offer Arabic and the operator’s preferred language, with a short audio version.',
  },
  {
    title: 'At the valve',
    text: 'The message links to a run page that speaks first. The operator presses Start when the water opens, and the phone calls out when to close it.',
  },
  {
    title: 'After the water stops',
    text: 'The phone asks whether the water reached every palm. One tap logs the run, and one more sends the result to the owner on WhatsApp. If some palms stayed dry, any cut waits for a check.',
  },
];

/** The run page on the same site, for the link at the end of the message. */
function runPageUrl(): string {
  if (typeof window === 'undefined') return hrefFor('run');
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${hrefFor('run')}`;
}

export function MessageView() {
  const { block, plan, review } = useFarmRecord();
  const lang = useAppState((state) => state.lang);
  const info = langInfo(lang);

  const message = useMemo(
    () => buildWeeklyMessage({ block, plan, review, lang }),
    [block, plan, review, lang],
  );

  const [changing, setChanging] = useState(false);
  const [logged, setLogged] = useState<PumpRun | null>(null);
  const [copied, setCopied] = useState(false);
  const shared = withRunLink(message.text, runPageUrl());

  const confirm = () => {
    setChanging(false);
    setLogged(
      logRun({
        plannedMinutes: review.minutes,
        actualMinutes: review.minutes,
        status: 'as-planned',
      }),
    );
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shared);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="page on-paper">
      <div className="page__inner">
        <header className="page__header">
          <p className="label">The service</p>
          <h1 className="page__title">The worker needs a stop time.</h1>
          <p className="page__lede">
            Liwa’s date farms draw on groundwater. An extra run takes water from the well, while too
            little can leave salt around the roots. The worker needs a stop time that accounts for
            both.
          </p>
        </header>

        <div className="message-view">
          <div className="message-view__side">
            <ol className="message-view__steps">
              {STEPS.map((step) => (
                <li key={step.title}>
                  <h2>{step.title}</h2>
                  <p className="prose">{step.text}</p>
                </li>
              ))}
            </ol>

            <fieldset className="message-view__langs">
              <legend className="label">Message language</legend>
              <div className="segmented">
                {LANGS.map((option) => (
                  <label key={option.code} className="segmented__option">
                    <input
                      type="radio"
                      name="message-language"
                      value={option.code}
                      checked={lang === option.code}
                      onChange={() => setLang(option.code)}
                    />
                    <span lang={option.code}>{option.nativeLabel}</span>
                  </label>
                ))}
              </div>
              {lang !== 'en' && (
                <p className="message-view__lang-note">
                  {info.label} wording read through on 19 December and found clear. Read it with the
                  operator before the first real message.
                </p>
              )}
            </fieldset>

            <section className="message-view__handoff" aria-label="WhatsApp handoff">
              <p className="label">Manual WhatsApp handoff</p>
              <pre className="message-view__text" dir={message.dir} lang={message.lang}>
                {shared}
              </pre>
              <div className="message-view__buttons">
                <a
                  className="button"
                  href={whatsAppLink(shared)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in WhatsApp
                </a>
                <button type="button" className="button button--quiet" onClick={copy}>
                  {copied ? 'Copied' : 'Copy the text'}
                </button>
              </div>
              <p className="prose message-view__hint">
                WhatsApp opens with the text ready. You choose the operator and press send.
              </p>
            </section>

            <a className="more-link" href={hrefFor('waterline')}>
              Explore the 3D waterline <span aria-hidden="true">›</span>
            </a>
          </div>

          <div className="message-view__phone">
            <MessagePreview
              message={message}
              footnote={`${block.synthetic ? 'Synthetic example' : 'Pilot block record'} • ${info.label} preview`}
              onConfirm={confirm}
              onChange={() => {
                setLogged(null);
                setChanging(true);
              }}
            />
            <a className="button button--primary button--block message-view__run" href={hrefFor('run')}>
              Open the operator’s run page <span aria-hidden="true">›</span>
            </a>
            <RunReply
              key={`${review.minutes}-${changing}`}
              plannedMinutes={review.minutes}
              changing={changing}
              onDone={() => setChanging(false)}
              logged={logged}
              onLogged={setLogged}
            />
          </div>
        </div>

        <p className="page__foot">
          Field design: one block, one worker, one weekly plan. Example times are for the storyboard
          only.
        </p>
      </div>
    </main>
  );
}
