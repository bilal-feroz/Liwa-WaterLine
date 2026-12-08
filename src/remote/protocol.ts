import type { CameraShot } from '../state/appState';

/**
 * What a phone and the stage say to each other. Everything arriving from a
 * phone is untrusted: it is read field by field here and anything that does
 * not fit is dropped before it can reach the stage.
 */
export const PROTOCOL_VERSION = 1;

/** A voter sends one guess. The presenter's phone drives the stage. */
export type Role = 'voter' | 'presenter';

export type ClientMessage =
  /** First message on a connection. `key` asks for the presenter role. */
  | { t: 'hello'; v: number; id: string; key?: string }
  | { t: 'vote'; minutes: number }
  /** `held` is true while a finger is on the dial, so the slab stays down. */
  | { t: 'dial'; minutes: number; held: boolean }
  | { t: 'shot'; shot: CameraShot }
  | { t: 'reveal' }
  | { t: 'again' }
  | { t: 'voting'; open: boolean }
  /** Start the pump for what is on the dial, or stop it where it is. */
  | { t: 'pump'; on: boolean };

/** What a phone needs to draw its page. */
export interface StageSnapshot {
  blockName: string;
  usualMinutes: number;
  dialMax: number;
  flowLpm: number;
  dialMinutes: number;
  shot: CameraShot;
  planRevealed: boolean;
  /** Null until the reveal, so a phone cannot read the answer early. */
  planMinutes: number | null;
  /** True when the revealed plan is a held reduction. */
  hold: boolean;
  votingOpen: boolean;
  voteCount: number;
  /** True while a run is playing on the stage. */
  pumping: boolean;
}

export type HostMessage =
  | { t: 'welcome'; v: number; role: Role }
  | { t: 'state'; stage: StageSnapshot }
  /** The guess the stage now holds for this phone. Null once a new round clears it. */
  | { t: 'voted'; minutes: number | null }
  /** The stage has closed the room. */
  | { t: 'closed' };

const SHOTS: readonly CameraShot[] = ['dunes', 'block', 'grove', 'pump', 'tank'];
const MAX_MINUTES = 1440;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isMinutes = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_MINUTES;

const isId = (value: unknown, maxLength: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= maxLength;

const isShot = (value: unknown): value is CameraShot =>
  typeof value === 'string' && (SHOTS as readonly string[]).includes(value);

/** A message from a phone, or null if it is not one we understand. */
export function readClientMessage(value: unknown): ClientMessage | null {
  if (!isObject(value)) return null;

  switch (value.t) {
    case 'hello': {
      if (value.v !== PROTOCOL_VERSION || !isId(value.id, 64)) return null;
      const hello: ClientMessage = { t: 'hello', v: PROTOCOL_VERSION, id: value.id };
      if (isId(value.key, 64)) hello.key = value.key;
      return hello;
    }
    case 'vote':
      return isMinutes(value.minutes) ? { t: 'vote', minutes: value.minutes } : null;
    case 'dial':
      return isMinutes(value.minutes) && typeof value.held === 'boolean'
        ? { t: 'dial', minutes: value.minutes, held: value.held }
        : null;
    case 'shot':
      return isShot(value.shot) ? { t: 'shot', shot: value.shot } : null;
    case 'reveal':
      return { t: 'reveal' };
    case 'again':
      return { t: 'again' };
    case 'voting':
      return typeof value.open === 'boolean' ? { t: 'voting', open: value.open } : null;
    case 'pump':
      return typeof value.on === 'boolean' ? { t: 'pump', on: value.on } : null;
    default:
      return null;
  }
}

function readSnapshot(value: unknown): StageSnapshot | null {
  if (!isObject(value)) return null;
  const v = value;
  const ok =
    typeof v.blockName === 'string' &&
    v.blockName.length <= 80 &&
    isMinutes(v.usualMinutes) &&
    isMinutes(v.dialMax) &&
    v.dialMax > 0 &&
    typeof v.flowLpm === 'number' &&
    Number.isFinite(v.flowLpm) &&
    v.flowLpm >= 0 &&
    isMinutes(v.dialMinutes) &&
    isShot(v.shot) &&
    typeof v.planRevealed === 'boolean' &&
    (v.planMinutes === null || isMinutes(v.planMinutes)) &&
    typeof v.hold === 'boolean' &&
    typeof v.votingOpen === 'boolean' &&
    typeof v.voteCount === 'number' &&
    Number.isInteger(v.voteCount) &&
    v.voteCount >= 0 &&
    // A stage that says nothing about its pump is one that is not running it.
    (v.pumping === undefined || typeof v.pumping === 'boolean');
  if (!ok) return null;

  return {
    blockName: v.blockName as string,
    usualMinutes: v.usualMinutes as number,
    dialMax: v.dialMax as number,
    flowLpm: v.flowLpm as number,
    dialMinutes: v.dialMinutes as number,
    shot: v.shot as CameraShot,
    planRevealed: v.planRevealed as boolean,
    planMinutes: v.planMinutes as number | null,
    hold: v.hold as boolean,
    votingOpen: v.votingOpen as boolean,
    voteCount: v.voteCount as number,
    pumping: v.pumping === true,
  };
}

/** A message from the stage, or null if it is not one we understand. */
export function readHostMessage(value: unknown): HostMessage | null {
  if (!isObject(value)) return null;

  switch (value.t) {
    case 'welcome':
      return value.v === PROTOCOL_VERSION && (value.role === 'voter' || value.role === 'presenter')
        ? { t: 'welcome', v: PROTOCOL_VERSION, role: value.role }
        : null;
    case 'state': {
      const stage = readSnapshot(value.stage);
      return stage ? { t: 'state', stage } : null;
    }
    case 'voted':
      return value.minutes === null || isMinutes(value.minutes)
        ? { t: 'voted', minutes: value.minutes }
        : null;
    case 'closed':
      return { t: 'closed' };
    default:
      return null;
  }
}
