import { describe, expect, it } from 'vitest';
import { pickVoice } from './speech';

const voice = (lang: string, name = lang) => ({ lang, name }) as SpeechSynthesisVoice;

describe('pickVoice', () => {
  const voices = [voice('en-US'), voice('en-GB'), voice('ar-SA'), voice('hi-IN')];

  it('prefers an exact match', () => {
    expect(pickVoice(voices, 'en-GB')?.lang).toBe('en-GB');
  });

  it('falls back to another region of the same language', () => {
    expect(pickVoice(voices, 'ar-AE')?.lang).toBe('ar-SA');
  });

  it('handles underscore tags reported by some Android voices', () => {
    expect(pickVoice([voice('ur_PK')], 'ur-PK')?.lang).toBe('ur_PK');
  });

  it('returns null when the language is not installed', () => {
    expect(pickVoice(voices, 'ur-PK')).toBeNull();
  });
});
