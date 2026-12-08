import { useId, useState, type FormEvent } from 'react';
import { formatDate } from '../model/format';
import {
  notesFor,
  summariseVoices,
  VOICE_QUESTION,
  VOICE_ROLE_LABEL,
  VOICE_ROLES,
  type VoiceRole,
} from '../model/voices';
import { addVoiceNote, removeVoiceNote } from '../state/actions';
import { useAppState } from '../state/appState';
import './TwoVoices.css';

function VoiceCard({ role }: { role: VoiceRole }) {
  const voices = useAppState((state) => state.voices);
  const notes = notesFor(voices, role);
  const [answer, setAnswer] = useState('');
  const [change, setChange] = useState('');
  const answerId = useId();
  const changeId = useId();
  const label = VOICE_ROLE_LABEL[role];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!addVoiceNote({ role, answer, change })) return;
    setAnswer('');
    setChange('');
  };

  return (
    <article className="voice">
      <header className="voice__header">
        <p className="label">{label}</p>
        <span className={notes.length > 0 ? 'tag tag--plan' : 'tag'}>
          {notes.length > 0 ? `${notes.length} recorded` : 'Not asked yet'}
        </span>
      </header>
      <p className="voice__question">“{VOICE_QUESTION[role]}”</p>

      {notes.length > 0 && (
        <ul className="voice__notes">
          {notes.map((note) => (
            <li key={note.id}>
              <div>
                <p className="label">{formatDate(note.date, true)}</p>
                <p>{note.answer}</p>
                {note.change && (
                  <p className="voice__change">
                    <strong>Changed:</strong> {note.change}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="voice__remove"
                onClick={() => removeVoiceNote(note.id)}
                aria-label={`Remove the ${label.toLowerCase()}’s answer from ${formatDate(note.date, true)}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="voice__form" onSubmit={submit}>
        <label className="field" htmlFor={answerId}>
          What the {label.toLowerCase()} said
          <textarea
            id={answerId}
            value={answer}
            maxLength={1000}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Their answer, in a sentence or two"
          />
        </label>
        <label className="field" htmlFor={changeId}>
          <span>
            One change it prompted <span className="field__hint">(optional)</span>
          </span>
          <input
            id={changeId}
            type="text"
            value={change}
            maxLength={500}
            onChange={(event) => setChange(event.target.value)}
            placeholder="What was altered in the message or the plan"
          />
        </label>
        <button type="submit" className="button button--quiet" disabled={answer.trim() === ''}>
          Record the answer
        </button>
      </form>
    </article>
  );
}

/**
 * The brief's "two voices": one question for the owner, one for the operator.
 * Notes carry a role and never a name.
 */
export function TwoVoices() {
  const voices = useAppState((state) => state.voices);
  const summary = summariseVoices(voices);

  const status = summary.bothHeard
    ? `Both voices recorded. ${summary.changes} of ${voices.length} answers prompted a change.`
    : `Still to ask: the ${summary.missing.map((role) => VOICE_ROLE_LABEL[role].toLowerCase()).join(' and the ')}.`;

  return (
    <div className="voices">
      <p className="voices__status" role="status">
        {status} <span>Write what was said, not who said it.</span>
      </p>
      <div className="voices__cards">
        {VOICE_ROLES.map((role) => (
          <VoiceCard key={role} role={role} />
        ))}
      </div>
    </div>
  );
}
