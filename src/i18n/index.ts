import { en } from './en';
import { fr, type Translation } from './fr';

export const LANGUAGES = ['fr', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

const TRANSLATIONS: Record<Language, Translation> = { fr, en };
/** British English: metric units, days before months and a 24-hour clock, as in flight files. */
const LOCALES: Record<Language, string> = { fr: 'fr-FR', en: 'en-GB' };

type LeafPaths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${LeafPaths<T[K]>}`;
}[keyof T & string];

/** Dot-separated path of a string in the translation file. */
export type MessageKey = LeafPaths<Translation>;
export type MessageParams = Record<string, string | number>;
export interface Message {
  key: MessageKey;
  params?: MessageParams;
}

let language: Language = 'fr';
let dateFormats = createDateFormats();
const listeners: (() => void)[] = [];

/** Chooses the language of the texts, numbers and dates, then has what is shown written again. */
export function setLanguage(newLanguage: Language): void {
  language = newLanguage;
  dateFormats = createDateFormats();
  listeners.forEach((listener) => listener());
}

/** Calls the listener after each change of language, until the page is closed. */
export function onLanguageChange(listener: () => void): void {
  listeners.push(listener);
}

export function getLanguage(): Language {
  return language;
}

/** Returns the translated text, with each {name} replaced by params.name. */
export function t(key: MessageKey, params: MessageParams = {}): string {
  return findText(key).replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    String(params[name] ?? placeholder),
  );
}

/** Formats a number with a fixed number of decimals. */
export function formatNumber(value: number, fractionDigits: number): string {
  return createNumberFormat(fractionDigits, 'negative').format(value);
}

/** Formats a number with a fixed number of decimals and an explicit sign, except for zero. */
export function formatSignedNumber(value: number, fractionDigits: number): string {
  return createNumberFormat(fractionDigits, 'exceptZero').format(value);
}

/** Formats a share, from 0 to 1, as a whole percentage, never ahead of it. */
export function formatPercent(share: number): string {
  // The margin makes up for the rounding of sums such as 0.6 + 0.3.
  const percent = Math.floor(share * 100 + 1e-6);
  return new Intl.NumberFormat(LOCALES[language], { style: 'percent' }).format(percent / 100);
}

/** Formats a timestamp as HH:MM:SS in the local time zone. */
export function formatTime(timeMs: number): string {
  return dateFormats.time.format(timeMs);
}

/** Formats the day of a timestamp in the local time zone, with a short month. */
export function formatDate(timeMs: number): string {
  return dateFormats.day.format(timeMs);
}

/** Formats a duration in hours and minutes. */
export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? t('units.hoursAndMinutes', { hours, minutes }) : t('units.minutes', { minutes });
}

function createDateFormats() {
  return {
    time: new Intl.DateTimeFormat(LOCALES[language], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }),
    day: new Intl.DateTimeFormat(LOCALES[language], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
}

function createNumberFormat(
  fractionDigits: number,
  signDisplay: 'negative' | 'exceptZero',
): Intl.NumberFormat {
  return new Intl.NumberFormat(LOCALES[language], {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    signDisplay,
  });
}

function findText(key: MessageKey): string {
  let node: unknown = TRANSLATIONS[language];
  for (const part of key.split('.')) {
    node = (node as Record<string, unknown>)[part];
  }
  return node as string;
}
