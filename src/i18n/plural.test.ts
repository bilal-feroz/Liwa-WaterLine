import { describe, expect, it } from 'vitest';
import { AR_DAY, AR_LITRE, AR_MINUTE, AR_PALM, arabicCount, englishCount } from './plural';

describe('arabicCount', () => {
  it('uses the plural for 3 to 10', () => {
    expect(arabicCount(7, AR_DAY)).toBe('7 أيام');
    expect(arabicCount(5, AR_MINUTE)).toBe('5 دقائق');
  });

  it('uses the singular for 11 to 99', () => {
    expect(arabicCount(40, AR_MINUTE)).toBe('40 دقيقة');
    expect(arabicCount(20, AR_PALM)).toBe('20 نخلة');
  });

  it('follows the last two digits above a hundred', () => {
    expect(arabicCount(120, AR_LITRE)).toBe('120 لترًا');
    expect(arabicCount(100, AR_LITRE)).toBe('100 لتر');
    expect(arabicCount(105, AR_LITRE)).toBe('105 لترات');
  });

  it('drops the digit for one and two', () => {
    expect(arabicCount(1, AR_DAY)).toBe('يوم واحد');
    expect(arabicCount(2, AR_DAY)).toBe('يومان');
  });
});

describe('englishCount', () => {
  it('pluralises unless the count is one', () => {
    expect(englishCount(1, 'minute')).toBe('1 minute');
    expect(englishCount(40, 'minute')).toBe('40 minutes');
    expect(englishCount(0, 'palm')).toBe('0 palms');
  });
});
