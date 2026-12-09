/** Room kept between a note and the edge of the view, pixels. */
export const NOTE_EDGE_PX = 8;

interface Size {
  width: number;
  height: number;
}

/**
 * Where to pin a note so that all of it stays in view. The note is centred
 * over its point and stands `rise` pixels above it; near an edge it slides
 * along rather than being cut off, and near the top it comes down.
 */
export function fitNote(x: number, y: number, note: Size, view: Size, rise = 0): [x: number, y: number] {
  const half = note.width / 2 + NOTE_EDGE_PX;
  // A note wider than the view cannot be saved by moving it, so it stays over its point.
  const fitsAcross = view.width >= half * 2;
  const pinnedX = fitsAcross ? Math.min(Math.max(x, half), view.width - half) : x;

  const tall = note.height + rise + NOTE_EDGE_PX;
  const pinnedY = view.height >= tall ? Math.max(y, tall) : y;

  return [pinnedX, pinnedY];
}
