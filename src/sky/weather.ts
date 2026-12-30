import {
  CLOUD_CLEARANCE_M,
  CLOUD_BASE_M_PER_DEGREE,
  CLOUD_MIN_HEIGHT_M,
  FOG_MAX_SPREAD,
  MANUAL_CLOUD_BASE_M,
  MANUAL_HIGH_COVER,
  MANUAL_MIDDLE_FROM,
} from '../config';

export const WEATHER_CHOICES = ['real', 'manual'] as const;
/** Sky to show: the real one of the flight, or one chosen by hand. */
export type WeatherChoice = (typeof WEATHER_CHOICES)[number];

/** Clouds at one moment. The covers go from 0 to 1. */
export interface Weather {
  low: number;
  middle: number;
  high: number;
  baseM: number; // altitude of the bottom of the low clouds, above sea level
}

export interface WeatherSample extends Weather {
  timeMs: number;
}

/** What Open-Meteo answers. The covers are percentages, and a missing value is null. */
export interface WeatherResponse {
  elevation: number;
  hourly: {
    time: number[]; // seconds since epoch
    cloud_cover_low: (number | null)[];
    cloud_cover_mid: (number | null)[];
    cloud_cover_high: (number | null)[];
    temperature_2m: (number | null)[];
    dew_point_2m: (number | null)[];
  };
}

/** The clouds chosen by hand, from a percentage of the sky. Returns null for a clear sky. */
export function createWeather(coverPercent: number): Weather | null {
  const cover = Math.min(coverPercent / 100, 1);
  if (cover <= 0) {
    return null;
  }
  const middle = Math.max(cover - MANUAL_MIDDLE_FROM, 0) / (1 - MANUAL_MIDDLE_FROM);
  return { low: cover, middle, high: Math.min(cover, MANUAL_HIGH_COVER), baseM: MANUAL_CLOUD_BASE_M };
}

/** Turns the hourly weather into clouds. `highestM` is the highest altitude of the flight. */
export function readWeather(response: WeatherResponse, highestM: number): WeatherSample[] {
  const { elevation, hourly } = response;
  return hourly.time.flatMap((seconds, i) => {
    const values = [
      hourly.cloud_cover_low[i],
      hourly.cloud_cover_mid[i],
      hourly.cloud_cover_high[i],
      hourly.temperature_2m[i],
      hourly.dew_point_2m[i],
    ];
    if (!values.every((value) => typeof value === 'number')) {
      return [];
    }
    const [low, middle, high, temperature, dewPoint] = values as [
      number,
      number,
      number,
      number,
      number,
    ];
    return {
      timeMs: seconds * 1000,
      low: low / 100,
      middle: middle / 100,
      high: high / 100,
      baseM: findCloudBase(elevation, temperature - dewPoint, highestM),
    };
  });
}

/**
 * Rising air makes a cloud where it has cooled down to its dew point, 125 m higher for each degree.
 *
 * This is measured in the valley, and mountains often have higher clouds. Pilots stay below the
 * clouds, so the base is raised above the flight, except for the fog that they fly over.
 */
export function findCloudBase(groundM: number, spread: number, highestM: number): number {
  const baseM = groundM + Math.max(spread * CLOUD_BASE_M_PER_DEGREE, CLOUD_MIN_HEIGHT_M);
  return spread < FOG_MAX_SPREAD ? baseM : Math.max(baseM, highestM + CLOUD_CLEARANCE_M);
}

/** Weather at a time, changing smoothly between two hours. Returns null without any sample. */
export function findWeather(samples: readonly WeatherSample[], timeMs: number): Weather | null {
  const next = samples.findIndex((sample) => sample.timeMs > timeMs);
  if (next <= 0) {
    return samples.at(next) ?? null;
  }
  const [before, after] = [samples[next - 1]!, samples[next]!];
  const share = (timeMs - before.timeMs) / (after.timeMs - before.timeMs);
  const mix = (key: keyof Weather) => before[key] + (after[key] - before[key]) * share;
  return { low: mix('low'), middle: mix('middle'), high: mix('high'), baseM: mix('baseM') };
}
