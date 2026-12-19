import type { Lang } from './lang';

/**
 * Words on the operator's phone page. Few of them, because the page speaks
 * first: an older operator told us he wants to hear the plan in his own
 * language, not read it. The Arabic and Urdu were read through on
 * 19 December and found clear; no Liwa operator has used them yet.
 */
export interface RunPhrases {
  listen: string;
  stopListening: string;
  minutesUnit: string;
  start: string;
  startHint: string;
  waterOn: string;
  left: string;
  stopNow: string;
  keepOpen: string;
  closeNow: string;
  closed: string;
  reachedQuestion: string;
  yes: string;
  no: string;
  saved: string;
  ran(minutes: number): string;
  undo: string;
  again: string;
  noVoice: string;
  readMessage: string;
  tellOwner: string;
  tellOwnerHint: string;
}

const en: RunPhrases = {
  listen: 'Listen',
  stopListening: 'Stop',
  minutesUnit: 'minutes',
  start: 'Start',
  startHint: 'Press when you open the water',
  waterOn: 'Water on',
  left: 'left',
  stopNow: 'Stop now',
  keepOpen: 'Keep this screen open',
  closeNow: 'Close the water now',
  closed: 'Closed',
  reachedQuestion: 'Did the water reach every palm?',
  yes: 'Yes, every palm',
  no: 'Some stayed dry',
  saved: 'Saved. Thank you.',
  ran: (minutes) => `The water ran ${minutes} minutes.`,
  undo: 'Undo',
  again: 'Back to the start',
  noVoice: 'This phone has no voice for this language.',
  readMessage: 'Read the message',
  tellOwner: 'Tell the owner',
  tellOwnerHint: 'WhatsApp opens with the result ready. Choose the owner and press send.',
};

const ar: RunPhrases = {
  listen: 'استمع',
  stopListening: 'إيقاف',
  minutesUnit: 'دقيقة',
  start: 'ابدأ',
  startHint: 'اضغط عندما تفتح الماء',
  waterOn: 'الماء مفتوح',
  left: 'متبقٍ',
  stopNow: 'أوقف الآن',
  keepOpen: 'أبقِ هذه الشاشة مفتوحة',
  closeNow: 'أغلق الماء الآن',
  closed: 'تم الإغلاق',
  reachedQuestion: 'هل وصل الماء إلى كل نخلة؟',
  yes: 'نعم، كل نخلة',
  no: 'بعضها بقي جافًا',
  saved: 'تم الحفظ. شكرًا.',
  ran: (minutes) => `جرى الماء ${minutes} دقيقة.`,
  undo: 'تراجع',
  again: 'العودة إلى البداية',
  noVoice: 'لا يوجد صوت لهذه اللغة على هذا الهاتف.',
  readMessage: 'اقرأ الرسالة',
  tellOwner: 'أخبر صاحب المزرعة',
  tellOwnerHint: 'يفتح واتساب والنتيجة جاهزة. اختر صاحب المزرعة واضغط إرسال.',
};

const ur: RunPhrases = {
  listen: 'سنیں',
  stopListening: 'روکیں',
  minutesUnit: 'منٹ',
  start: 'شروع کریں',
  startHint: 'پانی کھولتے وقت دبائیں',
  waterOn: 'پانی کھلا ہے',
  left: 'باقی',
  stopNow: 'ابھی روکیں',
  keepOpen: 'یہ اسکرین کھلی رکھیں',
  closeNow: 'اب پانی بند کریں',
  closed: 'بند کر دیا',
  reachedQuestion: 'کیا پانی ہر درخت تک پہنچا؟',
  yes: 'ہاں، ہر درخت تک',
  no: 'کچھ درخت سوکھے رہ گئے',
  saved: 'محفوظ ہو گیا۔ شکریہ۔',
  ran: (minutes) => `پانی ${minutes} منٹ چلا۔`,
  undo: 'واپس لیں',
  again: 'شروع پر واپس',
  noVoice: 'اس فون پر اس زبان کی آواز نہیں ہے۔',
  readMessage: 'پیغام پڑھیں',
  tellOwner: 'مالک کو بتائیں',
  tellOwnerHint: 'واٹس ایپ نتیجے کے ساتھ کھلے گا۔ مالک کو چنیں اور بھیجیں دبائیں۔',
};

export const RUN_PHRASES: Record<Lang, RunPhrases> = { en, ar, ur };
