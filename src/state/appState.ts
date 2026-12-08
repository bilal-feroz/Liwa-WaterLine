import { BLOCK_A } from '../data/blockA';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import type { Lang } from '../i18n/lang';
import type { Block } from '../model/block';
import type { PumpRun } from '../model/pumpLog';
import type { DailyWeather } from '../model/weeklyPlan';
import { createStore, useStore } from './createStore';

/** The three fixed camera moves of the exhibit. */
export type CameraShot = 'dunes' | 'grove' | 'tank';

/**
 * 'measured' uses the block record as it is. 'well-reading-missing' is the
 * second demo scenario: the same block with no well reading.
 */
export type Scenario = 'measured' | 'well-reading-missing';

export interface AppState {
  /** The block record everything is driven from. */
  block: Block;
  weather: readonly DailyWeather[];
  scenario: Scenario;

  /** Runtime currently set on the dial, minutes. */
  dialMinutes: number;
  /** True while the dial is being held. The slab lifts on release. */
  dragging: boolean;
  /** Whether the farm plan line has been revealed. */
  planRevealed: boolean;
  /** Runtimes the room locked in before the reveal. */
  guesses: readonly number[];
  shot: CameraShot;
  receiptOpen: boolean;

  /** Language of the weekly message. */
  lang: Lang;
  runs: readonly PumpRun[];
}

export function initialState(): AppState {
  return {
    block: BLOCK_A,
    weather: TRIAL_WEEK_WEATHER,
    scenario: 'measured',
    dialMinutes: BLOCK_A.usualMinutes,
    dragging: false,
    planRevealed: false,
    guesses: [],
    shot: 'dunes',
    receiptOpen: false,
    lang: 'en',
    runs: [],
  };
}

export const appStore = createStore<AppState>(initialState());

export function useAppState<S>(selector: (state: AppState) => S): S {
  return useStore(appStore, selector);
}
