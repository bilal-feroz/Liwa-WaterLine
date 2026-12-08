/**
 * Calendar-date helpers. Dates are ISO strings (YYYY-MM-DD) and all arithmetic
 * is done in UTC, so a log entered in Liwa reads the same on a laptop anywhere.
 */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function parseIsoDate(date: string): number {
  if (!ISO_DATE.test(date)) throw new RangeError(`Expected YYYY-MM-DD, got "${date}"`);
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new RangeError(`Not a real calendar date: "${date}"`);
  return ms;
}

export function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return toIsoDate(parseIsoDate(date) + days * MS_PER_DAY);
}

/** Every date from start to end, both included. */
export function eachDay(start: string, end: string): string[] {
  const from = parseIsoDate(start);
  const to = parseIsoDate(end);
  if (to < from) throw new RangeError(`Period ends (${end}) before it starts (${start})`);
  const days: string[] = [];
  for (let ms = from; ms <= to; ms += MS_PER_DAY) days.push(toIsoDate(ms));
  return days;
}

/** Number of calendar days in an inclusive range. */
export function calendarDays(start: string, end: string): number {
  return eachDay(start, end).length;
}

/** Today's date in the browser's local calendar. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
