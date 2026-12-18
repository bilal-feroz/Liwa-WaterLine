import {
  castRoomVote,
  endDrag,
  patchRoom,
  resetStage,
  revealPlan,
  setDial,
  setShot,
  setVotingOpen,
  startDrag,
} from '../state/actions';
import { appStore, type AppState } from '../state/appState';
import { runPump, stopPump } from '../state/pump';
import { deriveRecord, dialMax } from '../state/record';
import { isPumping, runSnapshot, subscribeRun } from '../state/runClock';
import {
  PROTOCOL_VERSION,
  readClientMessage,
  type ClientMessage,
  type HostMessage,
  type Role,
  type StageSnapshot,
} from './protocol';

/** What the phones are told about the stage. The plan stays out until the reveal. */
export function stageSnapshot(state: AppState): StageSnapshot {
  const { review } = deriveRecord(state.block, state.weather, state.scenario, state.runs);
  return {
    blockName: state.block.name,
    usualMinutes: state.block.usualMinutes,
    dialMax: dialMax(state.block.usualMinutes),
    flowLpm: state.block.flowLpm,
    dialMinutes: state.dialMinutes,
    shot: state.shot,
    planRevealed: state.planRevealed,
    planMinutes: state.planRevealed ? review.minutes : null,
    hold: state.planRevealed && review.decision === 'hold',
    votingOpen: state.room.votingOpen && !state.planRevealed,
    voteCount: Object.keys(state.room.votes).length,
    pumping: isPumping(runSnapshot()),
  };
}

interface Member {
  phoneId: string;
  role: Role;
  /** The guess this phone was last told the stage holds for it. */
  told: number | null;
}

export interface HostSessionOptions {
  /** Only a phone that presents this may drive the stage. */
  controlKey: string;
  send(connection: string, message: HostMessage): void;
  /** How updates to the phones are batched. Swapped out in tests. */
  defer?: (run: () => void) => void;
}

export interface HostSession {
  receive(connection: string, raw: unknown): void;
  leave(connection: string): void;
  /** Tell every phone the room is closing, then stop listening to the stage. */
  close(): void;
}

/**
 * The stage's side of the room. It decides what each phone may do: any phone
 * may send one guess, and only the paired presenter phone moves the dial,
 * the camera or the reveal.
 */
export function createHostSession({
  controlKey,
  send,
  defer = (run) => void setTimeout(run, 50),
}: HostSessionOptions): HostSession {
  const members = new Map<string, Member>();
  // Nothing to tell anyone until the stage differs from what a joiner is sent.
  let lastSent = JSON.stringify(stageSnapshot(appStore.get()));
  let pending = false;

  const countPhones = () => {
    const voters = new Set<string>();
    let presenters = 0;
    for (const member of members.values()) {
      if (member.role === 'presenter') presenters += 1;
      else voters.add(member.phoneId);
    }
    patchRoom({ phones: voters.size, presenters });
  };

  /** Tell a phone when the guess held for it changes, or is cleared for a new round. */
  const syncVote = (connection: string, member: Member) => {
    const votes = appStore.get().room.votes;
    const held = Object.hasOwn(votes, member.phoneId) ? votes[member.phoneId]! : null;
    if (held === member.told) return;
    member.told = held;
    send(connection, { t: 'voted', minutes: held });
  };

  const broadcast = () => {
    pending = false;
    for (const [connection, member] of members) syncVote(connection, member);

    const stage = stageSnapshot(appStore.get());
    const encoded = JSON.stringify(stage);
    if (encoded === lastSent) return;
    lastSent = encoded;
    for (const connection of members.keys()) send(connection, { t: 'state', stage });
  };

  // A dragged dial changes many times a second: send the phones one update per beat.
  const schedule = () => {
    if (pending) return;
    pending = true;
    defer(broadcast);
  };
  const unsubscribeStage = appStore.subscribe(schedule);
  // The run keeps its own clock. The phones only need to hear it start and stop.
  const unsubscribeRun = subscribeRun((run, previous) => {
    if (isPumping(run) !== isPumping(previous)) schedule();
  });

  const welcome = (connection: string, hello: Extract<ClientMessage, { t: 'hello' }>) => {
    const role: Role = hello.key !== undefined && hello.key === controlKey ? 'presenter' : 'voter';
    const member: Member = { phoneId: hello.id, role, told: null };
    members.set(connection, member);

    // The welcome goes first: a phone draws nothing until it knows its role.
    send(connection, { t: 'welcome', v: PROTOCOL_VERSION, role });
    send(connection, { t: 'state', stage: stageSnapshot(appStore.get()) });
    countPhones();

    // A phone that reloaded gets its earlier guess back.
    syncVote(connection, member);
  };

  const drive = (message: ClientMessage) => {
    switch (message.t) {
      case 'dial':
        if (message.held) startDrag();
        setDial(message.minutes);
        if (!message.held) endDrag();
        break;
      case 'shot':
        setShot(message.shot);
        break;
      case 'reveal': {
        const state = appStore.get();
        revealPlan(deriveRecord(state.block, state.weather, state.scenario, state.runs).review.minutes);
        break;
      }
      case 'again':
        resetStage();
        break;
      case 'voting':
        setVotingOpen(message.open);
        break;
      case 'pump':
        if (message.on) runPump();
        else stopPump();
        break;
      default:
        break;
    }
  };

  return {
    receive(connection, raw) {
      const message = readClientMessage(raw);
      if (!message) return;

      if (message.t === 'hello') {
        welcome(connection, message);
        return;
      }

      const member = members.get(connection);
      if (!member) return; // No hello yet.

      if (message.t === 'vote') {
        if (castRoomVote(member.phoneId, message.minutes)) syncVote(connection, member);
        return;
      }

      if (member.role === 'presenter') drive(message);
    },

    leave(connection) {
      if (members.delete(connection)) countPhones();
    },

    close() {
      unsubscribeStage();
      unsubscribeRun();
      for (const connection of members.keys()) send(connection, { t: 'closed' });
      members.clear();
    },
  };
}
