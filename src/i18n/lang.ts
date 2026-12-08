/**
 * Languages the weekly message is offered in: Arabic, plus the operator's
 * preferred language. The exhibit itself stays in English.
 */
export type Lang = 'en' | 'ar' | 'ur';

export type TextDirection = 'ltr' | 'rtl';

export interface LangInfo {
  code: Lang;
  /** Name in English, for the owner's controls. */
  label: string;
  /** Name in its own script, for the operator. */
  nativeLabel: string;
  dir: TextDirection;
  /** BCP 47 tag for dates. Latin digits, to match pump timers. */
  locale: string;
  /** BCP 47 tag used to pick a speech-synthesis voice. */
  speech: string;
}

export const LANGS: readonly LangInfo[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr', locale: 'en-GB', speech: 'en-GB' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl', locale: 'ar-AE-u-nu-latn', speech: 'ar-SA' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl', locale: 'ur-PK-u-nu-latn', speech: 'ur-PK' },
];

export function langInfo(code: Lang): LangInfo {
  const info = LANGS.find((lang) => lang.code === code);
  if (!info) throw new RangeError(`Unsupported language: ${code}`);
  return info;
}
