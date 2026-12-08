import { describe, expect, it } from 'vitest';
import { castVote, MAX_VOTERS, tallyVotes, topGuesses, type Votes } from './votes';

const votesOf = (...guesses: number[]): Votes =>
  Object.fromEntries(guesses.map((minutes, i) => [`phone-${i}`, minutes]));

describe('castVote', () => {
  it('records a first guess', () => {
    expect(castVote({}, 'a', 35, 60)).toEqual({ a: 35 });
  });

  it('lets a phone change its mind without counting twice', () => {
    const votes = castVote(castVote({}, 'a', 35, 60), 'a', 42, 60);
    expect(votes).toEqual({ a: 42 });
  });

  it('keeps guesses inside the dial', () => {
    expect(castVote({}, 'a', 900, 60)).toEqual({ a: 60 });
    expect(castVote({}, 'a', -5, 60)).toEqual({ a: 0 });
  });

  it('rounds to whole minutes', () => {
    expect(castVote({}, 'a', 37.6, 60)).toEqual({ a: 38 });
  });

  it('ignores a guess that is not a number', () => {
    const votes = { a: 30 };
    expect(castVote(votes, 'b', Number.NaN, 60)).toBe(votes);
    expect(castVote(votes, 'b', Number.POSITIVE_INFINITY, 60)).toBe(votes);
  });

  it('ignores a vote with no phone id', () => {
    const votes = { a: 30 };
    expect(castVote(votes, '', 40, 60)).toBe(votes);
  });

  it('returns the same votes when nothing changed', () => {
    const votes = { a: 30 };
    expect(castVote(votes, 'a', 30, 60)).toBe(votes);
  });

  it('stops taking new phones at the cap but lets known ones change', () => {
    let votes: Votes = {};
    for (let i = 0; i < MAX_VOTERS; i += 1) votes = castVote(votes, `p${i}`, 30, 60);
    expect(Object.keys(votes)).toHaveLength(MAX_VOTERS);

    expect(castVote(votes, 'one-too-many', 30, 60)).toBe(votes);
    expect(castVote(votes, 'p0', 45, 60).p0).toBe(45);
  });

  it('is not fooled by a phone id that names an object method', () => {
    expect(castVote({}, 'toString', 30, 60)).toEqual({ toString: 30 });
  });
});

describe('tallyVotes', () => {
  it('is empty before anyone votes', () => {
    expect(tallyVotes({})).toEqual({
      count: 0,
      median: null,
      lowest: null,
      highest: null,
      bins: [],
      busiest: 0,
    });
  });

  it('finds the middle guess of an odd room', () => {
    expect(tallyVotes(votesOf(50, 30, 40)).median).toBe(40);
  });

  it('averages the two middle guesses of an even room', () => {
    expect(tallyVotes(votesOf(30, 35, 40, 50)).median).toBe(37.5);
  });

  it('groups equal guesses and orders them by minutes', () => {
    const tally = tallyVotes(votesOf(40, 30, 40, 45, 40, 30));
    expect(tally.bins).toEqual([
      { minutes: 30, count: 2 },
      { minutes: 40, count: 3 },
      { minutes: 45, count: 1 },
    ]);
    expect(tally.busiest).toBe(3);
    expect(tally.lowest).toBe(30);
    expect(tally.highest).toBe(45);
    expect(tally.count).toBe(6);
  });
});

describe('topGuesses', () => {
  it('keeps the most common guesses, in order of minutes', () => {
    const tally = tallyVotes(votesOf(40, 40, 40, 30, 30, 55, 20, 45, 45));
    expect(topGuesses(tally, 3)).toEqual([30, 40, 45]);
  });

  it('returns every guess when there are fewer than the limit', () => {
    expect(topGuesses(tallyVotes(votesOf(50, 20)), 8)).toEqual([20, 50]);
  });

  it('returns nothing for an empty room', () => {
    expect(topGuesses(tallyVotes({}), 8)).toEqual([]);
  });
});
