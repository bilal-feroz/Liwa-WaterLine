import { useEffect, useState } from 'react';
import { langInfo } from '../i18n/lang';
import { pickVoice, speak, speechSupported, stopSpeaking, useVoices } from '../lib/speech';
import type { WeeklyMessage } from '../model/message';
import './MessagePreview.css';

interface MessagePreviewProps {
  message: WeeklyMessage;
  /** Shown under the card: where the values came from. */
  footnote: string;
  onConfirm(): void;
  onChange(): void;
}

const WAVEFORM = [5, 9, 6, 12, 8, 14, 10, 15, 9, 13, 7, 11, 6, 9, 5];

/**
 * The weekly message as the operator sees it: block, minutes per run, litres
 * per palm, a short audio version and two replies.
 */
export function MessagePreview({ message, footnote, onConfirm, onChange }: MessagePreviewProps) {
  const info = langInfo(message.lang);
  const voices = useVoices();
  const voice = pickVoice(voices, info.speech);
  const [playing, setPlaying] = useState(false);

  // Stop any speech when the message changes or the preview goes away.
  useEffect(() => {
    setPlaying(false);
    return stopSpeaking;
  }, [message.spoken]);

  const toggleAudio = () => {
    if (!voice) return;
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speak(message.spoken, voice, () => setPlaying(false));
  };

  const audioNote = !speechSupported()
    ? 'This browser cannot play the audio version.'
    : !voice
      ? `No ${info.label} voice is installed on this device.`
      : null;

  return (
    <article className="phone on-ink" aria-label="Weekly message preview">
      <p className="label phone__label">Weekly WhatsApp preview</p>

      <div className={`phone__message phone__message--${message.lang}`} dir={message.dir} lang={message.lang}>
        <h2 className="phone__heading">{message.heading}</h2>
        <p className="phone__week">{message.week}</p>

        <div className={`phone__card${message.decision === 'hold' ? ' is-hold' : ''}`}>
          <p className="phone__kicker">{message.kicker}</p>
          <p className="phone__headline tabular">{message.headline}</p>
          <p className="phone__body">{message.body}</p>
        </div>

        <button
          type="button"
          className="phone__audio"
          onClick={toggleAudio}
          disabled={!voice}
          aria-pressed={playing}
        >
          <span>{playing ? '■' : '▶'}</span>
          {message.actions.audio}
          <span className={`phone__wave${playing ? ' is-playing' : ''}`} aria-hidden="true">
            {WAVEFORM.map((height, i) => (
              <i key={i} style={{ height }} />
            ))}
          </span>
        </button>

        <div className="phone__replies">
          <button type="button" className="button button--primary" onClick={onConfirm}>
            {message.actions.confirm}
          </button>
          <button type="button" className="button" onClick={onChange}>
            {message.actions.change}
          </button>
        </div>
      </div>

      {audioNote && <p className="phone__note">{audioNote}</p>}
      <p className="phone__note">{footnote}</p>
    </article>
  );
}
