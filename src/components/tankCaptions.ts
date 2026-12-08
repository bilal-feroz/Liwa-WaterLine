import type { Review } from '../model/review';
import type { Waterline } from '../model/volume';

/** The words beside the tank. The 3D labels and the 2D diagram share them. */
export interface TankCaptions {
  slab: string;
  water: string;
  /** Empty until the plan has been revealed. */
  plan: string;
  /** True when the plan is a held reduction. */
  hold: boolean;
}

export function tankCaptions(
  w: Pick<Waterline, 'direction' | 'differenceMinutes' | 'usualMinutes' | 'chosenMinutes'>,
  review: Pick<Review, 'decision' | 'minutes'>,
  planRevealed: boolean,
): TankCaptions {
  const hold = review.decision === 'hold';
  const paused = hold && planRevealed && w.direction === 'less';
  const minutesApart = Math.abs(w.differenceMinutes);
  const baseMinutes = Math.min(w.usualMinutes, w.chosenMinutes);

  const slab = paused
    ? 'reduction on hold'
    : w.direction === 'more'
      ? `${minutesApart} extra ${minutesApart === 1 ? 'minute' : 'minutes'}`
      : `${minutesApart}-minute difference`;

  const water = w.direction === 'more' ? `${baseMinutes}-minute usual run` : `${baseMinutes}-minute run`;

  const plan = !planRevealed
    ? ''
    : hold
      ? `Hold: keep ${review.minutes} min`
      : `Farm plan: ${review.minutes} min`;

  return { slab, water, plan, hold };
}
