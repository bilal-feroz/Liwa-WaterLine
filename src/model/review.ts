import type { Block } from './block';
import type { WeeklyPlan } from './weeklyPlan';

/**
 * Review of a computed plan before it becomes a message.
 *
 * A well reading (ECw) and a soil reading (ECe) measure different things, and
 * too little water can leave salt around the roots. So a plan that cuts the
 * usual run is only issued when the conditions that make a cut safe are known.
 * Unknown conditions trigger a check before a cut.
 */
export type CheckId = 'well-reading' | 'drainage' | 'soil-reading' | 'flow';

export type ReviewDecision = 'issue' | 'hold';

export interface Review {
  decision: ReviewDecision;
  /** Minutes the worker is told to run this week. */
  minutes: number;
  /** Minutes the model computed. */
  plannedMinutes: number;
  usualMinutes: number;
  /** minutes − usualMinutes. Zero while a reduction is on hold. */
  changeMinutes: number;
  /** Unknowns that stop a reduction until they are checked. */
  blocking: CheckId[];
  /** Unknowns worth checking that do not stop the plan. */
  advisory: CheckId[];
}

export function reviewPlan(block: Block, plan: Pick<WeeklyPlan, 'minutes'>): Review {
  const blocking: CheckId[] = [];
  const advisory: CheckId[] = [];

  if (block.wellEcDsM === null) blocking.push('well-reading');
  if (block.drainage === 'unknown') blocking.push('drainage');
  if (block.soilEceDsM === null) advisory.push('soil-reading');
  if (block.flowSource === 'estimate') advisory.push('flow');

  const isReduction = plan.minutes < block.usualMinutes;
  const hold = isReduction && blocking.length > 0;
  const minutes = hold ? block.usualMinutes : plan.minutes;

  return {
    decision: hold ? 'hold' : 'issue',
    minutes,
    plannedMinutes: plan.minutes,
    usualMinutes: block.usualMinutes,
    changeMinutes: minutes - block.usualMinutes,
    blocking,
    advisory,
  };
}
