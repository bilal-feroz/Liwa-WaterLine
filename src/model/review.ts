import type { Block } from './block';
import type { WeeklyPlan } from './weeklyPlan';

/**
 * Review of a computed plan before it becomes a message.
 *
 * A well reading (ECw) and a soil reading (ECe) measure different things, and
 * too little water can leave salt around the roots. So a plan that cuts the
 * usual run is only issued when the conditions that make a cut safe are known.
 * Unknown conditions trigger a check before a cut.
 *
 * The operator's own report counts too: if the last run left palms dry, a
 * shorter run waits until someone has looked at the basins and the valve.
 */
export type CheckId = 'well-reading' | 'drainage' | 'coverage' | 'soil-reading' | 'flow';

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

/** What the operator reported from the field. */
export interface FieldReports {
  /** True when the last run that asked said the water did not reach every palm. */
  dryPalms?: boolean;
}

export function reviewPlan(
  block: Block,
  plan: Pick<WeeklyPlan, 'minutes'>,
  reports: FieldReports = {},
): Review {
  const blocking: CheckId[] = [];
  const advisory: CheckId[] = [];

  if (block.wellEcDsM === null) blocking.push('well-reading');
  if (block.drainage === 'unknown') blocking.push('drainage');
  if (reports.dryPalms) blocking.push('coverage');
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
