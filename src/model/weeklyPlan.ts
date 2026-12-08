import { areaPerPalmM2, type Block } from './block';
import { cropCoefficient } from './cropCoefficient';
import { palmDemandLitres, STUDY_ALLOWANCE, withAllowance } from './demand';
import { roundRuntime, RUNTIME_STEP_MIN, valveRuntimeMinutes } from './runtime';
import { runLitres } from './volume';

/** One day of reference evapotranspiration for the farm's coordinates. */
export interface DailyWeather {
  /** ISO date. */
  date: string;
  et0Mm: number;
}

export interface DayEstimate extends DailyWeather {
  /** Modelled demand, L per palm. */
  demandLitresPerPalm: number;
  /** Demand × allowance, L per palm. */
  allowedLitresPerPalm: number;
}

export interface WeeklyPlan {
  blockId: string;
  startDate: string;
  endDate: string;
  kc: number;
  areaPerPalmM2: number;
  allowance: number;
  days: DayEstimate[];

  /** Sum of the daily allowed volumes, L per palm for the whole week. */
  weeklyLitresPerPalm: number;
  /** Runs in the week at the block's usual frequency. */
  runs: number;
  /** Runtime before rounding, minutes per run. */
  exactMinutes: number;
  /** Runtime the worker is given, minutes per run. */
  minutes: number;
  /** Volume one run delivers at the rounded runtime, L. */
  litresPerRun: number;
  /** The same volume shared across the block, L per palm per run. */
  litresPerPalmPerRun: number;
}

export interface WeeklyPlanOptions {
  allowance?: number;
  stepMin?: number;
}

/**
 * Build one block's plan for a week of dated ET0.
 *
 * Each day is estimated on its own and the seven are summed. The total is then
 * spread evenly over the week's runs so the worker has a single stop time.
 */
export function buildWeeklyPlan(
  block: Block,
  weather: readonly DailyWeather[],
  { allowance = STUDY_ALLOWANCE, stepMin = RUNTIME_STEP_MIN }: WeeklyPlanOptions = {},
): WeeklyPlan {
  const first = weather[0];
  const last = weather[weather.length - 1];
  if (!first || !last) throw new RangeError('A weekly plan needs at least one day of ET0');
  if (block.runsPerDay <= 0) throw new RangeError('The block needs at least one run per day');

  const kc = cropCoefficient(block.groundCover);
  const areaM2 = areaPerPalmM2(block);

  const days: DayEstimate[] = weather.map(({ date, et0Mm }) => {
    const demandLitresPerPalm = palmDemandLitres({ kc, et0Mm, areaM2 });
    return {
      date,
      et0Mm,
      demandLitresPerPalm,
      allowedLitresPerPalm: withAllowance(demandLitresPerPalm, allowance),
    };
  });

  const weeklyLitresPerPalm = days.reduce((sum, day) => sum + day.allowedLitresPerPalm, 0);
  const runs = days.length * block.runsPerDay;
  const exactMinutes = valveRuntimeMinutes({
    litresPerPalm: weeklyLitresPerPalm / runs,
    palms: block.palms,
    flowLpm: block.flowLpm,
  });
  const minutes = roundRuntime(exactMinutes, stepMin);
  const litresPerRun = runLitres(minutes, block.flowLpm);

  return {
    blockId: block.id,
    startDate: first.date,
    endDate: last.date,
    kc,
    areaPerPalmM2: areaM2,
    allowance,
    days,
    weeklyLitresPerPalm,
    runs,
    exactMinutes,
    minutes,
    litresPerRun,
    litresPerPalmPerRun: litresPerRun / block.palms,
  };
}
