import type { HostHandlers, HostLink, PhoneHandlers, PhoneLink } from './link';

/**
 * Reaches other windows of the same browser through a BroadcastChannel.
 * Nothing leaves the machine, so it works with the venue's network down:
 * the presenter can drive a projector window from a second window.
 */
const channelName = (code: string) => `waterline-room-${code}`;

type Envelope =
  | { kind: 'join'; from: string }
  | { kind: 'accept'; to: string }
  | { kind: 'up'; from: string; data: unknown }
  | { kind: 'down'; to: string; data: unknown }
  | { kind: 'leave'; from: string }
  | { kind: 'gone' };

const isEnvelope = (value: unknown): value is Envelope =>
  typeof value === 'object' && value !== null && typeof (value as { kind?: unknown }).kind === 'string';

const newId = () => `w${Math.random().toString(36).slice(2, 10)}`;

export function localHostLink(code: string): HostLink {
  let channel: BroadcastChannel | null = null;
  const joined = new Set<string>();

  return {
    async open(handlers: HostHandlers) {
      if (typeof BroadcastChannel === 'undefined') throw new Error('No BroadcastChannel here');
      channel = new BroadcastChannel(channelName(code));
      channel.onmessage = (event: MessageEvent<unknown>) => {
        const envelope = event.data;
        if (!isEnvelope(envelope)) return;

        if (envelope.kind === 'join') {
          joined.add(envelope.from);
          channel?.postMessage({ kind: 'accept', to: envelope.from } satisfies Envelope);
        } else if (envelope.kind === 'up' && joined.has(envelope.from)) {
          handlers.onMessage(envelope.from, envelope.data);
        } else if (envelope.kind === 'leave' && joined.delete(envelope.from)) {
          handlers.onLeave(envelope.from);
        }
      };
    },

    send(connection, data) {
      if (joined.has(connection)) {
        channel?.postMessage({ kind: 'down', to: connection, data } satisfies Envelope);
      }
    },

    close() {
      channel?.postMessage({ kind: 'gone' } satisfies Envelope);
      channel?.close();
      channel = null;
      joined.clear();
    },
  };
}

export function localPhoneLink(code: string, timeoutMs = 500): PhoneLink {
  let channel: BroadcastChannel | null = null;
  const id = newId();

  const close = () => {
    channel?.postMessage({ kind: 'leave', from: id } satisfies Envelope);
    channel?.close();
    channel = null;
  };

  return {
    open(handlers: PhoneHandlers) {
      return new Promise<void>((resolve, reject) => {
        if (typeof BroadcastChannel === 'undefined') {
          reject(new Error('No BroadcastChannel here'));
          return;
        }
        const opened = new BroadcastChannel(channelName(code));
        channel = opened;

        // No stage in this browser answers quickly, or not at all.
        const timer = setTimeout(() => {
          close();
          reject(new Error('No stage in this browser'));
        }, timeoutMs);

        opened.onmessage = (event: MessageEvent<unknown>) => {
          const envelope = event.data;
          if (!isEnvelope(envelope)) return;

          if (envelope.kind === 'accept' && envelope.to === id) {
            clearTimeout(timer);
            resolve();
          } else if (envelope.kind === 'down' && envelope.to === id) {
            handlers.onMessage(envelope.data);
          } else if (envelope.kind === 'gone') {
            handlers.onLost();
          }
        };

        opened.postMessage({ kind: 'join', from: id } satisfies Envelope);
      });
    },

    send(data) {
      channel?.postMessage({ kind: 'up', from: id, data } satisfies Envelope);
    },

    close,
  };
}
