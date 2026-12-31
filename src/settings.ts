import {
  DEFAULT_MODEL_LOOK,
  DEFAULT_PLACE_CHOICES,
  DEFAULT_OUTFIT,
  DEFAULT_PREPARATION,
  DEFAULT_SKY,
  DEFAULT_TRACK_LOOK,
  DEFAULT_TRACK_MODE,
  SETTING_RANGES,
  SKIN_TONES,
} from './config';
import { isColorwayId, isGearId, isHelmetFinish, type Outfit } from './gear/outfit';
import type { Preparation } from './igc/types';
import type { ModelLook } from './map/paraglider';
import type { PlaceChoices } from './places/places';
import { TRACK_MODES, type TrackMode } from './map/track';
import { WEATHER_CHOICES, type WeatherChoice } from './sky/weather';

const STORAGE_KEY = 'settings';
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

/** Choices of the user, kept on the device. */
export interface Settings extends Preparation, Outfit, ModelLook, PlaceChoices {
  trackMode: TrackMode;
  trackTransparency: number;
  showsClouds: boolean;
  weather: WeatherChoice;
  cloudCover: number;
  /** False when the user places the sun, with the two values of `SunPlace`, from 0 to 1. */
  usesFlightTime: boolean;
  sunPosition: number;
  sunSeason: number;
}

export type SettingKey = keyof Settings;

const DEFAULT_SETTINGS: Settings = {
  ...DEFAULT_OUTFIT,
  ...DEFAULT_PREPARATION,
  ...DEFAULT_SKY,
  ...DEFAULT_MODEL_LOOK,
  ...DEFAULT_PLACE_CHOICES,
  trackMode: DEFAULT_TRACK_MODE,
  ...DEFAULT_TRACK_LOOK,
};

/** Holds the settings, and tells the rest of the page when they change. */
export class SettingsStore {
  private values: Settings;
  private readonly listeners = new Set<(changed: ReadonlySet<SettingKey>) => void>();

  private hasSaveFailed = false;

  constructor(
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'>,
    private readonly onSaveError: () => void = () => undefined,
  ) {
    this.values = { ...DEFAULT_SETTINGS, ...this.read() };
  }

  get(): Readonly<Settings> {
    return this.values;
  }

  update(changes: Partial<Settings>): void {
    const next = { ...this.values, ...changes };
    const keys = Object.keys(next) as SettingKey[];
    const changed = new Set(keys.filter((key) => next[key] !== this.values[key]));
    if (changed.size === 0) {
      return;
    }
    this.values = next;
    this.write();
    for (const listener of this.listeners) {
      listener(changed);
    }
  }

  /** False when the last change could not be kept on the device. */
  get isSaved(): boolean {
    return !this.hasSaveFailed;
  }

  /** Gives back their default values to some of the settings. */
  reset(keys: readonly SettingKey[]): void {
    this.update(Object.fromEntries(keys.map((key) => [key, DEFAULT_SETTINGS[key]])));
  }

  /** Takes the settings of another device. Those that it does not give get their default values. */
  replace(values: Partial<Settings>): void {
    this.update({ ...DEFAULT_SETTINGS, ...values });
  }

  /** Tells whether some of the settings are not at their default values. */
  isChanged(keys: readonly SettingKey[]): boolean {
    return keys.some((key) => this.values[key] !== DEFAULT_SETTINGS[key]);
  }

  /** Calls the listener with the settings that changed. Returns an unsubscribe function. */
  onChange(listener: (changed: ReadonlySet<SettingKey>) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private read(): Partial<Settings> {
    try {
      return keepValidSettings(JSON.parse(this.storage.getItem(STORAGE_KEY) ?? '{}'));
    } catch {
      // Private browsing can block the storage, and its content can be damaged.
      return {};
    }
  }

  private write(): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.values));
      this.hasSaveFailed = false;
    } catch {
      // The settings still apply until the page is closed.
      this.hasSaveFailed = true;
      this.onSaveError();
    }
  }
}

/** Drops the values that an older version of the site, or something else, may have stored. */
export function keepValidSettings(stored: unknown): Partial<Settings> {
  if (typeof stored !== 'object' || stored === null) {
    return {};
  }
  const entries = Object.entries(stored).filter(
    ([key, value]) => key in DEFAULT_SETTINGS && isValid(key as SettingKey, value),
  );
  return Object.fromEntries(entries);
}

function isValid(key: SettingKey, value: unknown): boolean {
  if (key === 'trackMode') {
    return TRACK_MODES.some((mode) => mode === value);
  }
  if (key === 'weather') {
    return WEATHER_CHOICES.some((choice) => choice === value);
  }
  if (key === 'wingId' || key === 'harnessId' || key === 'helmetId') {
    return isGearId(key, value);
  }
  // A colorway of another model shows as the first one of the model.
  if (key === 'wingColorway' || key === 'harnessColorway') {
    return isColorwayId(key, value);
  }
  if (key === 'helmetFinish') {
    return isHelmetFinish(value);
  }
  if (key === 'skinColor') {
    return SKIN_TONES.some((tone) => tone === value);
  }
  if (isNumberKey(key)) {
    const { min, max } = SETTING_RANGES[key];
    return typeof value === 'number' && value >= min && value <= max;
  }
  const expected = DEFAULT_SETTINGS[key];
  if (typeof expected === 'string') {
    return typeof value === 'string' && COLOR_PATTERN.test(value);
  }
  return typeof value === typeof expected;
}

function isNumberKey(key: SettingKey): key is keyof typeof SETTING_RANGES {
  return key in SETTING_RANGES;
}
