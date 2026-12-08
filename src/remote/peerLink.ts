import type { DataConnection, Peer } from 'peerjs';
import type { HostHandlers, HostLink, PhoneHandlers, PhoneLink } from './link';

/**
 * Reaches any phone, on any network, over WebRTC. PeerJS's public broker
 * introduces the phone to the stage; after that the messages travel between
 * the two browsers. The broker sees the room code and nothing about the farm.
 *
 * The library is loaded only when a room is opened or joined.
 */
const stageId = (code: string) => `wl-stage-${code.toLowerCase()}`;

const OPEN_TIMEOUT_MS = 15_000;

export function peerHostLink(code: string): HostLink {
  let peer: Peer | null = null;
  const connections = new Map<string, DataConnection>();

  return {
    async open(handlers: HostHandlers) {
      const { Peer } = await import('peerjs');
      const opened = new Peer(stageId(code));
      peer = opened;

      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('The broker did not answer')), OPEN_TIMEOUT_MS);
        opened.once('open', () => {
          clearTimeout(timer);
          resolve();
        });
        opened.once('error', (error) => {
          clearTimeout(timer);
          reject(error);
        });
      }).catch((error: unknown) => {
        opened.destroy();
        peer = null;
        throw error;
      });

      opened.on('connection', (connection) => {
        const id = connection.connectionId;
        const gone = () => {
          if (connections.delete(id)) handlers.onLeave(id);
        };
        connection.on('open', () => connections.set(id, connection));
        connection.on('data', (data) => {
          connections.set(id, connection);
          handlers.onMessage(id, data);
        });
        connection.on('close', gone);
        connection.on('error', gone);
      });

      // The broker connection can drop on venue Wi-Fi. Phones already joined
      // are unaffected; reconnecting lets new ones in.
      opened.on('disconnected', () => {
        if (!opened.destroyed) opened.reconnect();
      });
      opened.on('error', () => {
        // Reported per connection above. Nothing to do for the room as a whole.
      });
    },

    send(connection, data) {
      const target = connections.get(connection);
      if (target?.open) target.send(data);
    },

    close() {
      peer?.destroy();
      peer = null;
      connections.clear();
    },
  };
}

export function peerPhoneLink(code: string): PhoneLink {
  let peer: Peer | null = null;
  let connection: DataConnection | null = null;

  const close = () => {
    peer?.destroy();
    peer = null;
    connection = null;
  };

  return {
    async open(handlers: PhoneHandlers) {
      const { Peer } = await import('peerjs');
      const opened = new Peer();
      peer = opened;

      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('The stage did not answer')), OPEN_TIMEOUT_MS);
        const fail = (error: unknown) => {
          clearTimeout(timer);
          reject(error);
        };

        // Includes "no such room": the broker knows no stage with this code.
        opened.once('error', fail);
        opened.once('open', () => {
          const joined = opened.connect(stageId(code), { reliable: true, serialization: 'json' });
          connection = joined;
          joined.once('open', () => {
            clearTimeout(timer);
            resolve();
          });
          joined.on('data', (data) => handlers.onMessage(data));
          joined.on('close', () => handlers.onLost());
          joined.on('error', fail);
        });
      }).catch((error: unknown) => {
        close();
        throw error;
      });
    },

    send(data) {
      if (connection?.open) connection.send(data);
    },

    close,
  };
}
