import { fr } from './fr';

export const LANGUAGE = 'fr';
export const LOCALE = 'fr-FR';

type LeafPaths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${LeafPaths<T[K]>}`;
}[keyof T & string];

/** Dot-separated path of a string in the translation file. */
export type MessageKey = LeafPaths<typeof fr>;
export type MessageParams = Record<string, string | number>;
export interface Message {
  key: MessageKey;
  params?: MessageParams;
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

/** Formats a timestamp as HH:MM:SS in the local time zone. */
export function formatTime(timeMs: number): string {
  return timeFormat.format(timeMs);
}

/** Formats the day of a timestamp in the local time zone, with a short month. */
export function formatDate(timeMs: number): string {
  return dateFormat.format(timeMs);
}

/** Formats a duration in hours and minutes. */
export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? t('units.hoursAndMinutes', { hours, minutes }) : t('units.minutes', { minutes });
}

const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function createNumberFormat(
  fractionDigits: number,
  signDisplay: 'negative' | 'exceptZero',
): Intl.NumberFormat {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    signDisplay,
  });
}

function findText(key: MessageKey): string {
  let node: unknown = fr;
  for (const part of key.split('.')) {
    node = (node as Record<string, unknown>)[part];
  }
  return node as string;
}
