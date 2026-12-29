import { type Language, LANGUAGES } from './index';

const STORAGE_KEY = 'language';
const FALLBACK: Language = 'en';

/** The language chosen on this device, or else the one of the browser. */
export function findLanguage(): Language {
  return chooseLanguage(readStored(), navigator.language);
}

/** Any French browser gets French, and all the others get English. */
export function chooseLanguage(stored: string | null, browserLanguage: string): Language {
  const primary = browserLanguage.toLowerCase().split('-')[0];
  return toLanguage(stored) ?? toLanguage(primary) ?? FALLBACK;
}

/** Keeps the choice on the device. */
export function storeLanguage(language: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Private browsing can block the storage: the browser then decides.
  }
}

function toLanguage(code: string | null | undefined): Language | undefined {
  return LANGUAGES.find((language) => language === code);
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
