import { useMemo } from 'react';
import type { Block } from '../model/block';
import { reviewPlan, type Review } from '../model/review';
import { waterline, type Waterline } from '../model/volume';
import { buildWeeklyPlan, type DailyWeather, type WeeklyPlan } from '../model/weeklyPlan';
import { useAppState, type Scenario } from './appState';

/**
 * Everything derived from the block record. The dial, the tank volume, the
 * receipt and the message all come from this one computation.
 */
export interface FarmRecord {
  /** The block as the current scenario sees it. */
  block: Block;
  plan: WeeklyPlan;
  review: Review;
}

export function effectiveBlock(block: Block, scenario: Scenario): Block {
  return scenario === 'well-reading-missing' ? { ...block, wellEcDsM: null } : block;
}

export function deriveRecord(
  block: Block,
  weather: readonly DailyWeather[],
  scenario: Scenario,
): FarmRecord {
  const seen = effectiveBlock(block, scenario);
  const plan = buildWeeklyPlan(seen, weather);
  return { block: seen, plan, review: reviewPlan(seen, plan) };
}

export function useFarmRecord(): FarmRecord {
  const block = useAppState((state) => state.block);
  const weather = useAppState((state) => state.weather);
  const scenario = useAppState((state) => state.scenario);
  return useMemo(() => deriveRecord(block, weather, scenario), [block, weather, scenario]);
}

/** The usual run against whatever the dial is set to. */
export function useWaterline(): Waterline {
  const usualMinutes = useAppState((state) => state.block.usualMinutes);
  const flowLpm = useAppState((state) => state.block.flowLpm);
  const chosenMinutes = useAppState((state) => state.dialMinutes);
  return useMemo(
    () => waterline({ usualMinutes, chosenMinutes, flowLpm }),
    [usualMinutes, chosenMinutes, flowLpm],
  );
}

/** Upper end of the dial: a round number comfortably above the usual run. */
export function dialMax(usualMinutes: number): number {
  return Math.max(60, Math.ceil((usualMinutes + 10) / 10) * 10);
}
