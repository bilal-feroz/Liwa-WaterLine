/**
 * A room is one stage and the phones pointed at it. Its code is short enough
 * to read off a projector and type on a phone, and leaves out the characters
 * people mix up (0 and O, 1 and I).
 */
export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

/** Returns that many random bytes. Swapped out in tests. */
type RandomBytes = (length: number) => Iterable<number>;

const cryptoBytes: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

function randomText(length: number, random: RandomBytes): string {
  // 32 symbols, so the low five bits of each byte pick one without bias.
  const bytes = random(length);
  let text = '';
  for (const byte of bytes) text += ROOM_ALPHABET[byte & 31];
  return text;
}

export function newRoomCode(random: RandomBytes = cryptoBytes): string {
  return randomText(ROOM_CODE_LENGTH, random);
}

/** The secret that lets one phone drive the stage. Longer than a room code: it is never typed. */
export function newControlKey(random: RandomBytes = cryptoBytes): string {
  return randomText(20, random);
}

/** Tidy what someone typed: upper case, no spaces or dashes. */
export function normaliseRoomCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

export function isRoomCode(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length === ROOM_CODE_LENGTH &&
    [...value].every((char) => ROOM_ALPHABET.includes(char))
  );
}

/** Grouped in threes so it is easier to read aloud. */
export function formatRoomCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}
