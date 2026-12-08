import { isRoomCode, normaliseRoomCode } from './roomCode';

/**
 * The address a phone opens to join a room. The code sits in the query
 * string, ahead of the hash the app routes on, so a QR scanner keeps it.
 */
export function joinUrl(
  page: Pick<Location, 'origin' | 'pathname'>,
  code: string,
  key?: string | null,
): string {
  const query = new URLSearchParams({ room: code });
  if (key) query.set('key', key);
  return `${page.origin}${page.pathname}?${query.toString()}#/join`;
}

export interface JoinParams {
  /** A well-formed room code, or null. */
  code: string | null;
  /** The presenter key from a pairing link, or null. */
  key: string | null;
}

export function readJoinParams(search: string): JoinParams {
  const query = new URLSearchParams(search);
  const code = normaliseRoomCode(query.get('room') ?? '');
  const key = query.get('key');
  return {
    code: isRoomCode(code) ? code : null,
    key: key && key.length <= 64 ? key : null,
  };
}

/** Phones cannot reach a page served from this machine only. */
export function reachableByPhones(hostname: string): boolean {
  return !(
    hostname === 'localhost' ||
    hostname === '[::1]' ||
    hostname.startsWith('127.') ||
    hostname.endsWith('.localhost')
  );
}
