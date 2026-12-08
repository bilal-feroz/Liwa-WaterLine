/**
 * Counted nouns. Arabic changes the noun with the number (one, two, 3 to 10,
 * 11 to 99, hundreds), so each noun carries its own forms.
 */
export interface ArabicForms {
  /** Used alone, without a digit: "دقيقة واحدة". */
  one: string;
  /** Dual, without a digit: "دقيقتان". */
  two: string;
  /** 3 to 10: plural. */
  few: string;
  /** 11 to 99: singular accusative. */
  many: string;
  /** Hundreds and everything else: singular. */
  other: string;
}

const arabicRules = new Intl.PluralRules('ar');

export function arabicCount(n: number, forms: ArabicForms): string {
  switch (arabicRules.select(n)) {
    case 'one':
      return forms.one;
    case 'two':
      return forms.two;
    case 'few':
      return `${n} ${forms.few}`;
    case 'many':
      return `${n} ${forms.many}`;
    default:
      return `${n} ${forms.other}`;
  }
}

export function englishCount(n: number, singular: string, plural: string = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

export const AR_MINUTE: ArabicForms = {
  one: 'دقيقة واحدة',
  two: 'دقيقتان',
  few: 'دقائق',
  many: 'دقيقة',
  other: 'دقيقة',
};

export const AR_DAY: ArabicForms = {
  one: 'يوم واحد',
  two: 'يومان',
  few: 'أيام',
  many: 'يومًا',
  other: 'يوم',
};

export const AR_PALM: ArabicForms = {
  one: 'نخلة واحدة',
  two: 'نخلتان',
  few: 'نخلات',
  many: 'نخلة',
  other: 'نخلة',
};

export const AR_LITRE: ArabicForms = {
  one: 'لتر واحد',
  two: 'لتران',
  few: 'لترات',
  many: 'لترًا',
  other: 'لتر',
};
