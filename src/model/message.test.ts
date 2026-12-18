import { describe, expect, it } from 'vitest';
import { BLOCK_A } from '../data/blockA';
import { TRIAL_WEEK_WEATHER } from '../data/weekWeather';
import { buildWeeklyMessage, withRunLink, whatsAppLink } from './message';
import { reviewPlan } from './review';
import { buildWeeklyPlan } from './weeklyPlan';

const plan = buildWeeklyPlan(BLOCK_A, TRIAL_WEEK_WEATHER);
const review = reviewPlan(BLOCK_A, plan);

const noWell = { ...BLOCK_A, wellEcDsM: null };
const heldReview = reviewPlan(noWell, plan);

describe('buildWeeklyMessage', () => {
  it('matches the English preview in the brief', () => {
    const message = buildWeeklyMessage({ block: BLOCK_A, plan, review, lang: 'en' });
    expect(message.heading).toBe('Block A · 20 palms');
    expect(message.kicker).toBe('Daily run');
    expect(message.headline).toBe('40 minutes');
    expect(message.body).toBe(
      'Once each morning for 7 days. About 120 L per palm per run. If the flow changes, ask for a check.',
    );
    expect(message.actions.confirm).toBe('Ran as planned');
    expect(message.actions.change).toBe('Changed / ask');
    expect(message.week).toBe('14–20 Dec 2026');
    expect(message.dir).toBe('ltr');
  });

  it('writes the Arabic message right to left with Latin digits', () => {
    const message = buildWeeklyMessage({ block: BLOCK_A, plan, review, lang: 'ar' });
    expect(message.dir).toBe('rtl');
    expect(message.heading).toBe('القطاع أ · 20 نخلة');
    expect(message.headline).toBe('40 دقيقة');
    expect(message.body).toContain('7 أيام');
    expect(message.body).toContain('120 لترًا');
    expect(message.week).toBe('من 14 إلى 20 ديسمبر');
  });

  it('writes the Urdu message', () => {
    const message = buildWeeklyMessage({ block: BLOCK_A, plan, review, lang: 'ur' });
    expect(message.dir).toBe('rtl');
    expect(message.heading).toBe('بلاک اے · کھجور کے 20 درخت');
    expect(message.headline).toBe('40 منٹ');
    expect(message.body).toContain('120 لیٹر');
  });

  it('keeps the usual run and says why when the reduction is on hold', () => {
    const message = buildWeeklyMessage({ block: noWell, plan, review: heldReview, lang: 'en' });
    expect(message.decision).toBe('hold');
    expect(message.kicker).toBe('Keep the usual run');
    expect(message.headline).toBe('50 minutes');
    expect(message.body).toContain('We are checking the well water before changing the time.');
    expect(message.body).not.toContain('per palm');
  });

  it('tells the operator the time stays while dry palms are checked', () => {
    const held = reviewPlan(BLOCK_A, plan, { dryPalms: true });
    const english = buildWeeklyMessage({ block: BLOCK_A, plan, review: held, lang: 'en' });
    expect(english.headline).toBe('50 minutes');
    expect(english.body).toContain('We are checking that the water reaches every palm');
    const arabic = buildWeeklyMessage({ block: BLOCK_A, plan, review: held, lang: 'ar' });
    expect(arabic.body).toContain('وصول الماء إلى كل نخلة');
    const urdu = buildWeeklyMessage({ block: BLOCK_A, plan, review: held, lang: 'ur' });
    expect(urdu.body).toContain('ہر درخت تک پانی پہنچنے کی جانچ');
  });

  it('names both unknowns when well reading and drainage are missing', () => {
    const block = { ...noWell, drainage: 'unknown' as const };
    const message = buildWeeklyMessage({ block, plan, review: reviewPlan(block, plan), lang: 'en' });
    expect(message.body).toContain('the well water and the drainage');
  });

  it('describes blocks that run more than once a day', () => {
    const block = { ...BLOCK_A, runsPerDay: 2 };
    const twicePlan = buildWeeklyPlan(block, TRIAL_WEEK_WEATHER);
    const message = buildWeeklyMessage({
      block,
      plan: twicePlan,
      review: reviewPlan(block, twicePlan),
      lang: 'en',
    });
    expect(message.headline).toBe('20 minutes');
    expect(message.body).toContain('2 runs each day for 7 days');
    expect(message.body).toContain('About 60 L per palm per run');
  });

  it('gives a plain text version with numbered replies for WhatsApp', () => {
    const message = buildWeeklyMessage({ block: BLOCK_A, plan, review, lang: 'en' });
    expect(message.text.split('\n')).toEqual([
      '*Block A · 20 palms*',
      '14–20 Dec 2026',
      '',
      'Daily run: *40 minutes*',
      'Once each morning for 7 days. About 120 L per palm per run. If the flow changes, ask for a check.',
      '',
      '1 = Ran as planned',
      '2 = Changed / ask',
    ]);
  });

  it('gives a spoken version without the separator dot', () => {
    const message = buildWeeklyMessage({ block: BLOCK_A, plan, review, lang: 'en' });
    expect(message.spoken.startsWith('Block A, 20 palms. Daily run: 40 minutes.')).toBe(true);
  });
});

describe('whatsAppLink', () => {
  it('encodes the message into a wa.me link with no recipient', () => {
    const link = whatsAppLink('Daily run: *40 minutes*\n1 = Ran as planned');
    expect(link).toBe('https://wa.me/?text=Daily%20run%3A%20*40%20minutes*%0A1%20%3D%20Ran%20as%20planned');
  });
});

describe('withRunLink', () => {
  it('ends the message with the run page link on its own line', () => {
    expect(withRunLink('Daily run: *40 minutes*', 'https://liwa-waterline.vercel.app/#/run')).toBe(
      'Daily run: *40 minutes*\n\n▶ https://liwa-waterline.vercel.app/#/run',
    );
  });
});
