import { describe, expect, it } from 'vitest';
import { fitNote, NOTE_EDGE_PX } from './labelFit';

const note = { width: 240, height: 120 };
const view = { width: 390, height: 300 };

describe('fitNote', () => {
  it('leaves a note alone when there is room all round it', () => {
    expect(fitNote(195, 200, note, view, 14)).toEqual([195, 200]);
  });

  it('slides a note in from the left and right edges', () => {
    const [left] = fitNote(10, 200, note, view, 14);
    expect(left - note.width / 2).toBe(NOTE_EDGE_PX);
    const [right] = fitNote(385, 200, note, view, 14);
    expect(right + note.width / 2).toBe(view.width - NOTE_EDGE_PX);
  });

  it('brings a note down when its point is too near the top', () => {
    const [, y] = fitNote(195, 30, note, view, 14);
    // The note stands above its point, so its top edge is what has to clear the view.
    expect(y - 14 - note.height).toBe(NOTE_EDGE_PX);
  });

  it('never moves a note up: a point low in the view keeps its note above it', () => {
    expect(fitNote(195, 295, note, view, 14)[1]).toBe(295);
  });

  it('leaves a note that cannot fit where its point is', () => {
    const narrow = { width: 200, height: 100 };
    expect(fitNote(40, 60, note, narrow, 14)).toEqual([40, 60]);
  });

  it('handles the two directions on their own', () => {
    const [x, y] = fitNote(5, 5, note, view, 14);
    expect(x).toBe(note.width / 2 + NOTE_EDGE_PX);
    expect(y).toBe(note.height + 14 + NOTE_EDGE_PX);
  });
});
