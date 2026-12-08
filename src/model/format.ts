/**
 * Display formatting. Western digits everywhere, because that is what pump
 * timers and meters show.
 */
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatNumber(value: number, fractionDigits = 0): string {
  if (fractionDigits === 0) return whole.format(value);
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatLitres(litres: number, fractionDigits = 0): string {
  return `${formatNumber(litres, fractionDigits)} L`;
}

/** Explicit sign for differences: "−30" and "+12", with a true minus sign. */
export function formatSigned(value: number, fractionDigits = 0): string {
  const rounded = Number(value.toFixed(fractionDigits));
  if (rounded === 0) return formatNumber(0, fractionDigits);
  const sign = rounded < 0 ? '−' : '+';
  return `${sign}${formatNumber(Math.abs(rounded), fractionDigits)}`;
}

/** Heights under a metre read better in centimetres. */
export function formatHeight(metres: number): string {
  if (metres < 1) return `${formatNumber(metres * 100)} cm`;
  return `${formatNumber(metres, 2).replace(/\.?0+$/, '')} m`;
}

export function formatMinutes(minutes: number): string {
  return `${formatNumber(minutes)} min`;
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayMonthYear = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function formatDate(iso: string, withYear = false): string {
  return (withYear ? dayMonthYear : dayMonth).format(asDate(iso));
}

/** "14–18 Dec 2026", or "30 Dec – 2 Jan 2027" across months. */
export function formatDateRange(start: string, end: string): string {
  if (start === end) return formatDate(start, true);
  if (start.slice(0, 7) === end.slice(0, 7)) {
    return `${asDate(start).getUTCDate()}–${formatDate(end, true)}`;
  }
  return `${formatDate(start)} – ${formatDate(end, true)}`;
}
