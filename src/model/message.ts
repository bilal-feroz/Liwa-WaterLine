import { langInfo, type Lang, type TextDirection } from '../i18n/lang';
import {
  AR_DAY,
  AR_LITRE,
  AR_MINUTE,
  AR_PALM,
  arabicCount,
  englishCount,
} from '../i18n/plural';
import type { Block } from './block';
import { formatDateRange } from './format';
import type { CheckId, Review, ReviewDecision } from './review';
import { runLitres } from './volume';
import type { WeeklyPlan } from './weeklyPlan';

/**
 * The weekly message: block, days, minutes per run and litres per palm.
 * One builder feeds the on-screen preview, the audio version and the plain
 * text pasted into WhatsApp, so the three can never disagree.
 */
export interface WeeklyMessage {
  lang: Lang;
  dir: TextDirection;
  decision: ReviewDecision;
  /** "Block A · 20 palms" */
  heading: string;
  /** The dates the message covers. */
  week: string;
  /** "Daily run" */
  kicker: string;
  /** "40 minutes" */
  headline: string;
  body: string;
  actions: { confirm: string; change: string; audio: string };
  /** Plain text for the manual WhatsApp handoff. */
  text: string;
  /** What the short audio version says. */
  spoken: string;
}

interface Phrases {
  heading(name: string, palms: number): string;
  week(start: string, end: string): string;
  kicker: Record<ReviewDecision, string>;
  minutes(n: number): string;
  issueBody(runsPerDay: number, days: number, litresPerPalm: number): string;
  holdBody(runsPerDay: number, days: number, blocking: readonly CheckId[]): string;
  actions: WeeklyMessage['actions'];
}

const utcDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** Day number and month name in the message language, with Latin digits. */
function dayMonth(iso: string, locale: string): { day: number; month: string } {
  const date = utcDate(iso);
  const month = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(date);
  return { day: date.getUTCDate(), month };
}

/** Only the unknowns that are holding the plan are named to the worker. */
function namedChecks(blocking: readonly CheckId[], names: Partial<Record<CheckId, string>>): string[] {
  return blocking.flatMap((check) => names[check] ?? []);
}

const en: Phrases = {
  heading: (name, palms) => `${name} · ${englishCount(palms, 'palm')}`,
  week: (start, end) => formatDateRange(start, end),
  kicker: { issue: 'Daily run', hold: 'Keep the usual run' },
  minutes: (n) => englishCount(n, 'minute'),
  issueBody: (runsPerDay, days, litres) =>
    `${enFrequency(runsPerDay)} for ${englishCount(days, 'day')}. About ${litres} L per palm per run. If the flow changes, ask for a check.`,
  holdBody: (runsPerDay, days, blocking) => {
    const checks = namedChecks(blocking, {
      'well-reading': 'the well water',
      drainage: 'the drainage',
      coverage: 'that the water reaches every palm',
    });
    return `${enFrequency(runsPerDay)} for ${englishCount(days, 'day')}, as usual. We are checking ${checks.join(' and ')} before changing the time. If the flow changes, ask for a check.`;
  },
  actions: { confirm: 'Ran as planned', change: 'Changed / ask', audio: 'Play audio' },
};

function enFrequency(runsPerDay: number): string {
  return runsPerDay === 1 ? 'Once each morning' : `${runsPerDay} runs each day`;
}

const AR_LOCALE = langInfo('ar').locale;

const ar: Phrases = {
  heading: (name, palms) => `${name} · ${arabicCount(palms, AR_PALM)}`,
  week: (start, end) => {
    const from = dayMonth(start, AR_LOCALE);
    const to = dayMonth(end, AR_LOCALE);
    return from.month === to.month
      ? `من ${from.day} إلى ${to.day} ${to.month}`
      : `من ${from.day} ${from.month} إلى ${to.day} ${to.month}`;
  },
  kicker: { issue: 'التشغيل اليومي', hold: 'استمر على التشغيل المعتاد' },
  minutes: (n) => arabicCount(n, AR_MINUTE),
  issueBody: (runsPerDay, days, litres) =>
    `${arFrequency(runsPerDay)} لمدة ${arabicCount(days, AR_DAY)}. حوالي ${arabicCount(litres, AR_LITRE)} لكل نخلة في كل تشغيل. إذا تغيّر تدفق الماء، اطلب فحصًا.`,
  holdBody: (runsPerDay, days, blocking) => {
    const checks = namedChecks(blocking, {
      'well-reading': 'ماء البئر',
      drainage: 'الصرف',
      coverage: 'وصول الماء إلى كل نخلة',
    });
    return `${arFrequency(runsPerDay)} لمدة ${arabicCount(days, AR_DAY)} كالمعتاد. نفحص ${checks.join(' و')} قبل تغيير المدة. إذا تغيّر تدفق الماء، اطلب فحصًا.`;
  },
  actions: { confirm: 'تم حسب الخطة', change: 'تغيّر / اسأل', audio: 'تشغيل الصوت' },
};

function arFrequency(runsPerDay: number): string {
  if (runsPerDay === 1) return 'مرة واحدة كل صباح';
  if (runsPerDay === 2) return 'مرتان يوميًا';
  return `${runsPerDay} مرات يوميًا`;
}

const UR_LOCALE = langInfo('ur').locale;

const ur: Phrases = {
  heading: (name, palms) => `${name} · کھجور کے ${palms} درخت`,
  week: (start, end) => {
    const from = dayMonth(start, UR_LOCALE);
    const to = dayMonth(end, UR_LOCALE);
    return from.month === to.month
      ? `${from.day} سے ${to.day} ${to.month} تک`
      : `${from.day} ${from.month} سے ${to.day} ${to.month} تک`;
  },
  kicker: { issue: 'روزانہ پمپ کا وقت', hold: 'معمول کا وقت برقرار رکھیں' },
  minutes: (n) => `${n} منٹ`,
  issueBody: (runsPerDay, days, litres) =>
    `${days} دن تک ${urFrequency(runsPerDay)} پمپ چلائیں۔ ہر بار فی درخت تقریباً ${litres} لیٹر۔ اگر پانی کا بہاؤ بدل جائے تو جانچ کے لیے بتائیں۔`,
  holdBody: (runsPerDay, days, blocking) => {
    const checks = namedChecks(blocking, {
      'well-reading': 'کنویں کے پانی',
      drainage: 'نکاسی',
      coverage: 'ہر درخت تک پانی پہنچنے',
    });
    return `${days} دن تک ${urFrequency(runsPerDay)} معمول کے مطابق پمپ چلائیں۔ وقت بدلنے سے پہلے ${checks.join(' اور ')} کی جانچ ہو رہی ہے۔ اگر پانی کا بہاؤ بدل جائے تو جانچ کے لیے بتائیں۔`;
  },
  actions: { confirm: 'منصوبے کے مطابق چلایا', change: 'تبدیلی / سوال', audio: 'آواز سنیں' },
};

function urFrequency(runsPerDay: number): string {
  return runsPerDay === 1 ? 'ہر صبح ایک بار' : `روزانہ ${runsPerDay} بار`;
}

const PHRASES: Record<Lang, Phrases> = { en, ar, ur };

export interface WeeklyMessageInput {
  block: Block;
  plan: Pick<WeeklyPlan, 'startDate' | 'endDate' | 'days'>;
  review: Review;
  lang: Lang;
}

export function buildWeeklyMessage({ block, plan, review, lang }: WeeklyMessageInput): WeeklyMessage {
  const phrases = PHRASES[lang];
  const name = lang === 'en' ? block.name : (block.localName?.[lang] ?? block.name);
  const days = plan.days.length;
  const litresPerPalm = Math.round(runLitres(review.minutes, block.flowLpm) / block.palms);

  const heading = phrases.heading(name, block.palms);
  const week = phrases.week(plan.startDate, plan.endDate);
  const kicker = phrases.kicker[review.decision];
  const headline = phrases.minutes(review.minutes);
  const body =
    review.decision === 'hold'
      ? phrases.holdBody(block.runsPerDay, days, review.blocking)
      : phrases.issueBody(block.runsPerDay, days, litresPerPalm);

  const text = [
    `*${heading}*`,
    week,
    '',
    `${kicker}: *${headline}*`,
    body,
    '',
    `1 = ${phrases.actions.confirm}`,
    `2 = ${phrases.actions.change}`,
  ].join('\n');

  return {
    lang,
    dir: langInfo(lang).dir,
    decision: review.decision,
    heading,
    week,
    kicker,
    headline,
    body,
    actions: phrases.actions,
    text,
    spoken: `${heading.replace(' · ', ', ')}. ${kicker}: ${headline}. ${body}`,
  };
}

/** The message as sent, ending with the link to the operator's run page. */
export function withRunLink(text: string, runUrl: string): string {
  return `${text}\n\n▶ ${runUrl}`;
}

/** A wa.me link that opens WhatsApp with the message ready to send. */
export function whatsAppLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
