import { describe, expect, it } from 'vitest';
import { notesFor, summariseVoices, VOICE_QUESTION, type VoiceNote } from './voices';

const note = (patch: Partial<VoiceNote>): VoiceNote => ({
  id: 'n1',
  role: 'owner',
  date: '2026-12-14',
  answer: 'Yes, if the palms look the same after a week.',
  change: '',
  ...patch,
});

describe('VOICE_QUESTION', () => {
  it('asks the brief’s two questions', () => {
    expect(VOICE_QUESTION.owner).toBe('Would you approve this run?');
    expect(VOICE_QUESTION.operator).toBe('Which block, for how long?');
  });
});

describe('summariseVoices', () => {
  it('reports both roles as missing before anyone is asked', () => {
    const summary = summariseVoices([]);
    expect(summary.missing).toEqual(['owner', 'operator']);
    expect(summary.bothHeard).toBe(false);
    expect(summary.changes).toBe(0);
  });

  it('still waits for the operator after only the owner answers', () => {
    const summary = summariseVoices([note({})]);
    expect(summary.byRole).toEqual({ owner: 1, operator: 0 });
    expect(summary.missing).toEqual(['operator']);
    expect(summary.bothHeard).toBe(false);
  });

  it('is complete once both have been heard', () => {
    const summary = summariseVoices([note({}), note({ id: 'n2', role: 'operator' })]);
    expect(summary.missing).toEqual([]);
    expect(summary.bothHeard).toBe(true);
  });

  it('counts only notes that prompted a change', () => {
    const summary = summariseVoices([
      note({ change: 'Put the minutes on the first line.' }),
      note({ id: 'n2', role: 'operator', change: '   ' }),
      note({ id: 'n3', role: 'operator', change: 'Say "valve 2" rather than "Block A".' }),
    ]);
    expect(summary.changes).toBe(2);
  });
});

describe('notesFor', () => {
  it('returns one role, newest first', () => {
    const notes = [
      note({ id: 'a', date: '2026-12-09' }),
      note({ id: 'b', role: 'operator', date: '2026-12-10' }),
      note({ id: 'c', date: '2026-12-14' }),
    ];
    expect(notesFor(notes, 'owner').map((n) => n.id)).toEqual(['c', 'a']);
    expect(notesFor(notes, 'operator').map((n) => n.id)).toEqual(['b']);
  });

  it('leaves the original list in place', () => {
    const notes = [note({ id: 'a', date: '2026-12-09' }), note({ id: 'c', date: '2026-12-14' })];
    notesFor(notes, 'owner');
    expect(notes.map((n) => n.id)).toEqual(['a', 'c']);
  });
});
