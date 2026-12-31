/*
 * The gear of the pilot travels with a shared flight, in a comment line of the IGC file, which the parser
 * ignores. It comes from the settings of the sender, not from the file.
 */
import { DEFAULT_OUTFIT } from '../config';
import type { Outfit } from '../gear/outfit';
import { keepValidSettings } from '../settings';

const PREFIX = 'LXXXIGC3DOUTFIT';

/** The pieces of the outfit, without the other values of an object that holds them, as the settings do. */
function pickOutfit(values: object): Partial<Outfit> {
  return Object.fromEntries(Object.entries(values).filter(([key]) => key in DEFAULT_OUTFIT));
}

/** Adds the outfit to a file to share. */
export function addOutfit(text: string, outfit: Outfit): string {
  return `${text}\r\n${PREFIX}${JSON.stringify(pickOutfit(outfit))}`;
}

/** The outfit of a shared file, or `null` without one. What the site does not know takes its default. */
export function readOutfit(text: string): Outfit | null {
  const line = text.split(/\r?\n/).find((candidate) => candidate.startsWith(PREFIX));
  if (!line) {
    return null;
  }
  try {
    // A link can be made by anyone: each value is checked like those of a settings file.
    const values = keepValidSettings(JSON.parse(line.slice(PREFIX.length)));
    return { ...DEFAULT_OUTFIT, ...pickOutfit(values) };
  } catch {
    return null;
  }
}
