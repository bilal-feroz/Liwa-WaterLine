import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDateRange,
  formatHeight,
  formatLitres,
  formatMinutes,
  formatNumber,
  formatSigned,
} from './format';

describe('format', () => {
  it('groups thousands in litres', () => {
    expect(formatLitres(2400)).toBe('2,400 L');
    expect(formatLitres(79.36, 2)).toBe('79.36 L');
  });

  it('keeps requested decimals', () => {
    expect(formatNumber(39.68, 2)).toBe('39.68');
    expect(formatNumber(0.31, 2)).toBe('0.31');
  });

  it('signs differences with a true minus', () => {
    expect(formatSigned(-30)).toBe('−30');
    expect(formatSigned(12.5, 1)).toBe('+12.5');
    expect(formatSigned(0)).toBe('0');
    expect(formatSigned(-0.01)).toBe('0');
  });

  it('shows short heights in centimetres and tall ones in metres', () => {
    expect(formatHeight(0.6)).toBe('60 cm');
    expect(formatHeight(2.4)).toBe('2.4 m');
    expect(formatHeight(3)).toBe('3 m');
  });

  it('formats minutes', () => {
    expect(formatMinutes(40)).toBe('40 min');
  });

  it('formats dates and ranges', () => {
    expect(formatDate('2026-12-14')).toBe('14 Dec');
    expect(formatDateRange('2026-12-14', '2026-12-18')).toBe('14–18 Dec 2026');
    expect(formatDateRange('2026-12-30', '2027-01-02')).toBe('30 Dec – 2 Jan 2027');
    expect(formatDateRange('2026-12-19', '2026-12-19')).toBe('19 Dec 2026');
  });
});
