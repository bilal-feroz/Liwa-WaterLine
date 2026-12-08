import { BLOCK_A } from '../data/blockA';
import { BASELINE_PERIOD, TRIAL_PERIOD } from '../data/periods';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import type { Lang } from '../i18n/lang';
import type { Block } from '../model/block';
import type { Period, PumpRun } from '../model/pumpLog';
import type { VoiceNote } from '../model/voices';
import type { DailyWeather } from '../model/weeklyPlan';
import type { Votes } from '../remote/votes';
import { createStore, useStore } from './createStore';

/**
 * The exhibit's camera positions: arriving over the dunes, looking down on
 * the block, standing in the grove, at the pump, and at the tank.
 */
export type CameraShot = 'dunes' | 'block' | 'grove' | 'pump' | 'tank';

/**
 * 'measured' uses the block record as it is. 'well-reading-missing' is the
 * second demo scenario: the same block with no well reading.
 */
export type Scenario = 'measured' | 'well-reading-missing';

/** How far the room reaches: other windows of this browser, or any phone. */
export type RoomReach = 'this-browser' | 'internet';

/**
 * The room: the stage plus the phones pointed at it. Lives only as long as
 * the stage window does and is never saved.
 */
export interface RoomState {
  status: 'off' | 'opening' | 'open';
  code: string | null;
  /** Secret that lets one phone drive the stage. Never sent to voters. */
  controlKey: string | null;
  reach: RoomReach;
  /** Why phones on other networks cannot join, when they cannot. */
  notice: string | null;
  phones: number;
  presenters: number;
  votingOpen: boolean;
  votes: Votes;
}

export const ROOM_OFF: RoomState = {
  status: 'off',
  code: null,
  controlKey: null,
  reach: 'this-browser',
  notice: null,
  phones: 0,
  presenters: 0,
  votingOpen: true,
  votes: {},
};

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
  /** The two periods compared in the field evidence. */
  periods: { baseline: Period; trial: Period };
  /** What the owner and the operator said about the message. */
  voices: readonly VoiceNote[];

  room: RoomState;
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
    periods: { baseline: BASELINE_PERIOD, trial: TRIAL_PERIOD },
    voices: [],
    room: ROOM_OFF,
  };
}

export const appStore = createStore<AppState>(initialState());

export function useAppState<S>(selector: (state: AppState) => S): S {
  return useStore(appStore, selector);
}
