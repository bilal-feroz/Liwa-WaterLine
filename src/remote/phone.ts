import type { PhoneLink } from './link';
import { localPhoneLink } from './localLink';
import { peerPhoneLink } from './peerLink';
import {
  PROTOCOL_VERSION,
  readHostMessage,
  type ClientMessage,
  type Role,
  type StageSnapshot,
} from './protocol';

/** The phone's side of the room. */
export type PhoneStatus =
  /** Looking for the stage. */
  | 'connecting'
  | 'connected'
  /** The stage stopped answering. Trying again. */
  | 'lost'
  /** The presenter closed the room. */
  | 'closed'
  /** No stage was found for this code. */
  | 'failed';

export interface PhoneEvents {
  onStatus(status: PhoneStatus): void;
  onRole(role: Role): void;
  onStage(stage: StageSnapshot): void;
  /** The stage confirmed this phone's guess. */
  onVoted(minutes: number | null): void;
}

export interface PhoneSession {
  send(message: Exclude<ClientMessage, { t: 'hello' }>): void;
  leave(): void;
}

export interface JoinOptions {
  /** This phone's anonymous id. One vote is kept per id. */
  phoneId: string;
  /** Presenter key from the pairing link, if any. */
  key?: string | null;
  /** The links to try, in order. Swapped out in tests. */
  links?: ((code: string) => PhoneLink)[];
  retryDelayMs?: number;
  maxRetries?: number;
}

/** Same browser first: it answers in milliseconds and needs no network. */
const DEFAULT_LINKS = [(code: string) => localPhoneLink(code), (code: string) => peerPhoneLink(code)];

export function joinRoom(code: string, events: PhoneEvents, options: JoinOptions): PhoneSession {
  const { phoneId, key, links = DEFAULT_LINKS, retryDelayMs = 2000, maxRetries = 5 } = options;

  let link: PhoneLink | null = null;
  let left = false;
  let retries = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const drop = () => {
    link?.close();
    link = null;
  };

  const retry = () => {
    drop();
    if (left) return;
    if (retries >= maxRetries) {
      events.onStatus('failed');
      return;
    }
    retries += 1;
    events.onStatus('lost');
    retryTimer = setTimeout(() => void connect(), retryDelayMs);
  };

  const receive = (data: unknown) => {
    const message = readHostMessage(data);
    if (!message || left) return;

    switch (message.t) {
      case 'welcome':
        retries = 0;
        events.onRole(message.role);
        events.onStatus('connected');
        break;
      case 'state':
        events.onStage(message.stage);
        break;
      case 'voted':
        events.onVoted(message.minutes);
        break;
      case 'closed':
        left = true;
        drop();
        events.onStatus('closed');
        break;
    }
  };

  async function connect(): Promise<void> {
    if (left) return;
    events.onStatus(retries === 0 ? 'connecting' : 'lost');

    for (const make of links) {
      const candidate = make(code);
      try {
        await candidate.open({ onMessage: receive, onLost: retry });
      } catch {
        candidate.close();
        continue;
      }
      if (left) {
        candidate.close();
        return;
      }
      link = candidate;
      const hello: ClientMessage = { t: 'hello', v: PROTOCOL_VERSION, id: phoneId };
      if (key) hello.key = key;
      candidate.send(hello);
      return;
    }

    // Nothing answered. A first failure means the code is wrong or the room is shut.
    if (retries === 0) events.onStatus('failed');
    else retry();
  }

  void connect();

  return {
    send(message) {
      link?.send(message);
    },
    leave() {
      left = true;
      clearTimeout(retryTimer);
      drop();
    },
  };
}
