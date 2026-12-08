import type { Period } from '../model/pumpLog';

/**
 * Field protocol dates proposed in the brief. The same valve is followed
 * through both periods so they can be compared like with like.
 */
export const BASELINE_PERIOD: Period = {
  id: 'baseline',
  label: 'Usual routine',
  start: '2026-12-09',
  end: '2026-12-13',
};

export const TRIAL_PERIOD: Period = {
  id: 'trial',
  label: 'Reviewed plan',
  start: '2026-12-14',
  end: '2026-12-18',
};
