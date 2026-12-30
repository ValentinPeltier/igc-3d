import { afterEach, describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDuration,
  formatNumber,
  formatSignedNumber,
  formatTime,
  setLanguage,
  t,
} from '../src/i18n';
import { en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';
import { chooseLanguage } from '../src/i18n/language';

afterEach(() => setLanguage('fr'));

describe('the French texts', () => {
  it('keep their quotation marks with their words', () => {
    expect(JSON.stringify(fr)).not.toMatch(/«[^\u00a0]|[^\u00a0]»/);
  });
});

describe('t', () => {
  it('returns the text of a key in the current language', () => {
    expect(t('controls.play')).toBe('Lire');
    setLanguage('en');
    expect(t('controls.play')).toBe('Play');
  });

  it('replaces the parameters', () => {
    expect(t('warnings.skippedLines', { count: 3 })).toBe(
      '3 lignes illisibles ont été ignorées.',
    );
  });
});

describe('translations', () => {
  it('use the same parameters in every language', () => {
    expect(listParameters(en)).toEqual(listParameters(fr));
  });
});

describe('the texts', () => {
  it.each([
    ['French', fr],
    ['English', en],
  ])('are never empty: %s', (_language, texts) => {
    expect(listTexts(texts).filter((text) => !text.trim())).toEqual([]);
  });

  it('explain the natural movements with the words of the owner', () => {
    expect(fr.settings.lean).toBe('Mouvements naturels');
    expect(fr.settings.leanHelp).toMatch(/roulis.*tangage/);
    expect(en.settings.leanHelp).toMatch(/roll.*pitch/);
  });
});

describe('chooseLanguage', () => {
  it.each([
    ['fr', 'fr'],
    ['fr-CA', 'fr'],
    ['FR-ch', 'fr'],
    ['en-US', 'en'],
    ['zh-CN', 'en'],
    ['hi', 'en'],
    // Franco-Provençal is another language.
    ['frp', 'en'],
    ['', 'en'],
  ])('follows the browser: %s gives %s', (browserLanguage, expected) => {
    expect(chooseLanguage(null, browserLanguage)).toBe(expected);
  });

  it('prefers the choice of the user, unless it is damaged', () => {
    expect(chooseLanguage('en', 'fr-FR')).toBe('en');
    expect(chooseLanguage('fr', 'zh-CN')).toBe('fr');
    expect(chooseLanguage('xx', 'fr-FR')).toBe('fr');
  });
});

describe('formats', () => {
  const time = new Date(2026, 7, 3, 15, 4, 5).getTime();

  it('follow French habits', () => {
    expect(formatSignedNumber(2.4, 1)).toBe('+2,4');
    expect(['−1,1', '-1,1']).toContain(formatSignedNumber(-1.1, 1));
    expect(formatDate(time)).toBe('3 août 2026');
    expect(formatTime(time)).toBe('15:04:05');
  });

  it('follow English habits, with a 24-hour clock', () => {
    setLanguage('en');
    expect(formatSignedNumber(2.4, 1)).toBe('+2.4');
    expect(formatNumber(2345, 0)).toBe('2,345');
    expect(formatDate(time)).toBe('3 Aug 2026');
    expect(formatTime(time)).toBe('15:04:05');
    expect(formatDuration(5400)).toBe('1 h 30 min');
  });
});

/** Lists the parameters of each text, by key. */
function listParameters(node: object, path = ''): Record<string, string[]> {
  return Object.assign(
    {},
    ...Object.entries(node).map(([key, value]: [string, unknown]) =>
      typeof value === 'string'
        ? { [path + key]: [...value.matchAll(/\{\w+\}/g)].map(String).sort() }
        : listParameters(value as object, `${path}${key}.`),
    ),
  ) as Record<string, string[]>;
}

function listTexts(node: object): string[] {
  return Object.values(node).flatMap((value: unknown) =>
    typeof value === 'string' ? [value] : listTexts(value as object),
  );
}
