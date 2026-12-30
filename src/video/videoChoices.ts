import { VIDEO_FORMATS, type VideoFormat } from './videoFormat';

const STORAGE_KEY = 'video';

/** What the user wants to see in the video, on top of the map and its credits. */
export interface VideoChoices {
  statistics: boolean;
  profile: boolean;
  time: boolean;
  format: VideoFormat;
}

export const VIDEO_CHOICE_KEYS = ['statistics', 'profile', 'time'] as const;

/** The choices of the previous video, or else everything, in the format of the screen. */
export function readVideoChoices(storage: Pick<Storage, 'getItem'>): VideoChoices {
  const choices: VideoChoices = { statistics: true, profile: true, time: true, format: 'screen' };
  try {
    const stored: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    const values = stored as Partial<Record<string, unknown>> | null;
    for (const key of VIDEO_CHOICE_KEYS) {
      const value = values?.[key];
      if (typeof value === 'boolean') {
        choices[key] = value;
      }
    }
    choices.format = VIDEO_FORMATS.find((format) => format === values?.format) ?? choices.format;
  } catch {
    // Private browsing can block the storage, and its content can be damaged.
  }
  return choices;
}

/** Keeps the choices on the device for the next video. */
export function storeVideoChoices(storage: Pick<Storage, 'setItem'>, choices: VideoChoices): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(choices));
  } catch {
    // The video is made all the same.
  }
}
