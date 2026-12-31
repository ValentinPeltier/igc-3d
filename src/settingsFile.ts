import { type Language, LANGUAGES } from './i18n';
import { keepValidSettings, type Settings } from './settings';

/** Tells the files of the site apart from any other JSON file. */
const APP_ID = 'igc-3d';

/** What a settings file carries from a device to another. */
export interface SharedSettings {
  settings: Partial<Settings>;
  language?: Language;
}

/** Writes the content of a settings file. */
export function writeSettingsFile(settings: Readonly<Settings>, language: Language): string {
  return JSON.stringify({ app: APP_ID, language, settings }, null, 2);
}

/** Reads a settings file, without the values that this version does not know. Null when it gives none: it is another file. */
export function readSettingsFile(content: string): SharedSettings | null {
  const file = parseJson(content);
  if (!isObject(file) || file.app !== APP_ID || !isObject(file.settings)) {
    return null;
  }
  const settings = keepValidSettings(file.settings);
  // Importing nothing would only give back the default values.
  if (Object.keys(settings).length === 0) {
    return null;
  }
  return {
    settings,
    language: LANGUAGES.find((language) => language === file.language),
  };
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
