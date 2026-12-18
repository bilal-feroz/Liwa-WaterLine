import { langInfo, type Lang } from '../i18n/lang';
import { AR_MINUTE, arabicCount, englishCount } from '../i18n/plural';
import type { WeeklyMessage } from './message';
import type { PumpRun } from './pumpLog';

/**
 * What the operator sends back to the owner after a run: the block, the day,
 * the usual 1 or 2 reply, how long the water ran against the plan, and
 * whether it reached every palm.
 *
 * A reply of 1 or 2 alone is not proof the pump ran its time, and the run log
 * stays on the operator's phone. This puts the facts in the owner's WhatsApp.
 * It is written in Arabic for the owner, then again in the operator's
 * language when that is not Arabic, so both can read what was sent.
 */
export type ReportedRun = Pick<
  PumpRun,
  'date' | 'plannedMinutes' | 'actualMinutes' | 'status' | 'reachedAll'
>;

/** The parts of the weekly message the report repeats, in one language. */
export type ReportMessage = Pick<WeeklyMessage, 'heading' | 'actions'>;

interface ReportPhrases {
  ran(actual: number, planned: number | null): string;
  reached: string;
  dry: string;
}

const PHRASES: Record<Lang, ReportPhrases> = {
  en: {
    ran: (actual, planned) =>
      `The water ran ${englishCount(actual, 'minute')}${planned === null ? '' : ` (plan: ${planned})`}.`,
    reached: 'Every palm got water.',
    dry: 'Some palms stayed dry. Check the basins and the valve.',
  },
  ar: {
    ran: (actual, planned) =>
      `جرى الماء ${arabicCount(actual, AR_MINUTE)}${planned === null ? '' : ` (الخطة: ${planned})`}.`,
    reached: 'وصل الماء إلى كل نخلة.',
    dry: 'بعض النخيل بقي جافًا. افحص الأحواض والصمام.',
  },
  ur: {
    ran: (actual, planned) =>
      `پانی ${actual} منٹ چلا${planned === null ? '' : ` (منصوبہ: ${planned} منٹ)`}۔`,
    reached: 'پانی ہر درخت تک پہنچا۔',
    dry: 'کچھ درخت سوکھے رہ گئے۔ کیاریاں اور والو چیک کریں۔',
  },
};

function runDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(langInfo(lang).locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

function section(run: ReportedRun, message: ReportMessage, lang: Lang): string {
  const phrases = PHRASES[lang];
  const reply =
    run.status === 'as-planned' ? `1 = ${message.actions.confirm}` : `2 = ${message.actions.change}`;
  const lines = [
    `*${message.heading}*`,
    runDate(run.date, lang),
    reply,
    phrases.ran(run.actualMinutes, run.plannedMinutes),
  ];
  if (run.reachedAll !== undefined) lines.push(run.reachedAll ? phrases.reached : phrases.dry);
  return lines.join('\n');
}

/** The languages the report is written in: Arabic first, for the owner. */
export function reportLangs(operatorLang: Lang): Lang[] {
  return operatorLang === 'ar' ? ['ar'] : ['ar', operatorLang];
}

export function runReportText(
  run: ReportedRun,
  messageFor: (lang: Lang) => ReportMessage,
  operatorLang: Lang,
): string {
  return reportLangs(operatorLang)
    .map((lang) => section(run, messageFor(lang), lang))
    .join('\n\n');
}
