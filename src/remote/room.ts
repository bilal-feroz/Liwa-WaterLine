import { closeRoomState, patchRoom } from '../state/actions';
import { appStore } from '../state/appState';
import { createHostSession, type HostSession } from './hostSession';
import type { HostLink } from './link';
import { localHostLink } from './localLink';
import { peerHostLink } from './peerLink';
import { newControlKey, newRoomCode } from './roomCode';

/**
 * Opens and closes the room from the stage. The room always works between
 * windows of this browser. Reaching other phones needs the network; if that
 * part fails the room still opens and says so.
 */
interface OpenRoom {
  session: HostSession;
  links: HostLink[];
}

let room: OpenRoom | null = null;

export const NO_PHONES_NOTICE =
  'Phones on other networks cannot join right now. A second window of this browser still can.';

export interface RoomLinks {
  local(code: string): HostLink;
  remote(code: string): HostLink;
}

const DEFAULT_LINKS: RoomLinks = { local: localHostLink, remote: peerHostLink };

export async function openRoom(make: RoomLinks = DEFAULT_LINKS): Promise<void> {
  if (room || appStore.get().room.status !== 'off') return;

  const code = newRoomCode();
  const controlKey = newControlKey();
  patchRoom({ status: 'opening', code, controlKey, notice: null, votes: {}, votingOpen: true });

  const links = [make.local(code), make.remote(code)];
  // Each link numbers its own connections, so the link's place is kept in front.
  const session = createHostSession({
    controlKey,
    send(connection, message) {
      const split = connection.indexOf(':');
      links[Number(connection.slice(0, split))]?.send(connection.slice(split + 1), message);
    },
  });
  const opened = { session, links };
  room = opened;

  const results = await Promise.allSettled(
    links.map((link, index) =>
      link.open({
        onMessage: (connection, data) => session.receive(`${index}:${connection}`, data),
        onLeave: (connection) => session.leave(`${index}:${connection}`),
      }),
    ),
  );

  // Closed again while the links were still opening.
  if (room !== opened) return;

  const remoteUp = results[1]?.status === 'fulfilled';
  patchRoom({
    status: 'open',
    reach: remoteUp ? 'internet' : 'this-browser',
    notice: remoteUp ? null : NO_PHONES_NOTICE,
  });
}

export function closeRoom(): void {
  if (room) {
    room.session.close();
    for (const link of room.links) link.close();
    room = null;
  }
  closeRoomState();
}
