/**
 * "Two voices": the owner and the operator are each asked one question about
 * the weekly message. The team records the answer and any change it prompted.
 * This is user-test evidence and sits beside the pump log, not inside it.
 *
 * Notes hold a role, never a name.
 */
export type VoiceRole = 'owner' | 'operator';

export const VOICE_ROLES: readonly VoiceRole[] = ['owner', 'operator'];

export const VOICE_ROLE_LABEL: Record<VoiceRole, string> = {
  owner: 'Owner',
  operator: 'Operator',
};

export const VOICE_QUESTION: Record<VoiceRole, string> = {
  owner: 'Would you approve this run?',
  operator: 'Which block, for how long?',
};

export interface VoiceNote {
  id: string;
  role: VoiceRole;
  /** ISO date the question was asked. */
  date: string;
  /** What was said, in the team's words. */
  answer: string;
  /** One change to the message or the plan that the answer prompted. Empty if none. */
  change: string;
}

export interface VoicesSummary {
  byRole: Record<VoiceRole, number>;
  /** Roles nobody has asked yet. */
  missing: VoiceRole[];
  /** Notes that led to a change. */
  changes: number;
  /** True once both the owner and the operator have been heard. */
  bothHeard: boolean;
}

export function summariseVoices(notes: readonly VoiceNote[]): VoicesSummary {
  const byRole: Record<VoiceRole, number> = { owner: 0, operator: 0 };
  let changes = 0;
  for (const note of notes) {
    byRole[note.role] += 1;
    if (note.change.trim() !== '') changes += 1;
  }
  const missing = VOICE_ROLES.filter((role) => byRole[role] === 0);
  return { byRole, missing, changes, bothHeard: missing.length === 0 };
}

/** One role's notes, newest first. */
export function notesFor(notes: readonly VoiceNote[], role: VoiceRole): VoiceNote[] {
  return notes
    .filter((note) => note.role === role)
    .sort((a, b) => b.date.localeCompare(a.date));
}
