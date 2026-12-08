/**
 * The room's guesses. Each phone has one vote, and can change it until the
 * plan is revealed. Votes are kept by an anonymous phone id, never a name.
 */
export type Votes = Readonly<Record<string, number>>;

/** Enough for a hall, and a ceiling on what a misbehaving phone can add. */
export const MAX_VOTERS = 500;

/**
 * Record one phone's guess, replacing any earlier one. Returns the same
 * object when nothing changed, so the stage does not redraw for nothing.
 */
export function castVote(
  votes: Votes,
  voterId: string,
  minutes: number,
  maxMinutes: number,
): Votes {
  if (!Number.isFinite(minutes) || voterId === '') return votes;
  const guess = Math.min(maxMinutes, Math.max(0, Math.round(minutes)));

  const known = Object.hasOwn(votes, voterId);
  if (known && votes[voterId] === guess) return votes;
  if (!known && Object.keys(votes).length >= MAX_VOTERS) return votes;

  return { ...votes, [voterId]: guess };
}

export interface VoteBin {
  minutes: number;
  count: number;
}

export interface VoteTally {
  count: number;
  /** Middle guess. Null with no votes. */
  median: number | null;
  lowest: number | null;
  highest: number | null;
  /** One entry per distinct guess, in order of minutes. */
  bins: VoteBin[];
  /** The tallest bin, for scaling a chart. */
  busiest: number;
}

export function tallyVotes(votes: Votes): VoteTally {
  const guesses = Object.values(votes).sort((a, b) => a - b);
  const count = guesses.length;
  if (count === 0) {
    return { count: 0, median: null, lowest: null, highest: null, bins: [], busiest: 0 };
  }

  const counts = new Map<number, number>();
  for (const guess of guesses) counts.set(guess, (counts.get(guess) ?? 0) + 1);
  const bins = [...counts].map(([minutes, n]) => ({ minutes, count: n }));

  const middle = Math.floor(count / 2);
  const median =
    count % 2 === 1 ? guesses[middle]! : (guesses[middle - 1]! + guesses[middle]!) / 2;

  return {
    count,
    median,
    lowest: guesses[0]!,
    highest: guesses[count - 1]!,
    bins,
    busiest: Math.max(...bins.map((bin) => bin.count)),
  };
}

/**
 * The guesses worth drawing as lines on the tank: the most common ones,
 * returned in order of minutes. A hall of phones would otherwise fill the
 * glass with lines.
 */
export function topGuesses(tally: VoteTally, limit: number): number[] {
  return [...tally.bins]
    .sort((a, b) => b.count - a.count || a.minutes - b.minutes)
    .slice(0, limit)
    .map((bin) => bin.minutes)
    .sort((a, b) => a - b);
}
