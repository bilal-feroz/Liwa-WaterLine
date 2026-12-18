import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import type { Lang } from '../i18n/lang';
import { buildWeeklyMessage } from './message';
import { reviewPlan } from './review';
import { reportLangs, runReportText, type ReportedRun } from './runReport';
import { buildWeeklyPlan } from './weeklyPlan';

const plan = buildWeeklyPlan(BLOCK_A, TRIAL_WEEK_WEATHER);
const review = reviewPlan(BLOCK_A, plan);
const messageFor = (lang: Lang) => buildWeeklyMessage({ block: BLOCK_A, plan, review, lang });

const asPlanned: ReportedRun = {
  date: '2026-12-16',
  plannedMinutes: 40,
  actualMinutes: 40,
  status: 'as-planned',
  reachedAll: true,
};

describe('runReportText', () => {
  it('writes Arabic for the owner first, then the operator language', () => {
    expect(reportLangs('en')).toEqual(['ar', 'en']);
    expect(reportLangs('ur')).toEqual(['ar', 'ur']);
    expect(reportLangs('ar')).toEqual(['ar']);
  });

  it('reports a run that went as planned, in English after the Arabic', () => {
    const text = runReportText(asPlanned, messageFor, 'en');
    const [arabic, english] = text.split('\n\n');
    expect(english).toBe(
      [
        '*Block A · 20 palms*',
        '16 December 2026',
        '1 = Ran as planned',
        'The water ran 40 minutes (plan: 40).',
        'Every palm got water.',
      ].join('\n'),
    );
    expect(arabic).toContain('1 = تم حسب الخطة');
    expect(arabic).toContain('جرى الماء 40 دقيقة (الخطة: 40).');
    expect(arabic).toContain('وصل الماء إلى كل نخلة.');
  });

  it('says 2 and names the dry palms when the run changed', () => {
    const text = runReportText(
      { ...asPlanned, actualMinutes: 35, status: 'changed', reachedAll: false },
      messageFor,
      'ur',
    );
    const [arabic, urdu] = text.split('\n\n');
    expect(arabic).toContain('2 = تغيّر / اسأل');
    expect(arabic).toContain('بعض النخيل بقي جافًا.');
    expect(urdu).toContain('پانی 35 منٹ چلا (منصوبہ: 40 منٹ)۔');
    expect(urdu).toContain('کچھ درخت سوکھے رہ گئے۔');
  });

  it('sends one Arabic section when the operator reads Arabic', () => {
    const text = runReportText(asPlanned, messageFor, 'ar');
    expect(text.split('\n\n')).toHaveLength(1);
    expect(text).not.toMatch(/[A-Za-z]{3,}/);
  });

  it('leaves out the palm line when nobody was asked, and the plan when there was none', () => {
    const text = runReportText(
      { ...asPlanned, plannedMinutes: null, status: 'changed', reachedAll: undefined },
      messageFor,
      'en',
    );
    const english = text.split('\n\n')[1];
    expect(english).toContain('The water ran 40 minutes.');
    expect(english).not.toContain('plan:');
    expect(english).not.toContain('palm got water');
  });

  it('keeps Latin digits in the Arabic date', () => {
    expect(runReportText(asPlanned, messageFor, 'ar')).toContain('16 ديسمبر 2026');
  });
});
