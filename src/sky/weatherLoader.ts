import { WEATHER_ARCHIVE_URL, WEATHER_FIRST_YEAR, WEATHER_GRID_DEG, WEATHER_URL } from '../config';
import type { Flight } from '../igc/types';
import { readWeather, type WeatherResponse, type WeatherSample } from './weather';

const HOUR_MS = 3_600_000;
const VARIABLES =
  'cloud_cover_low,cloud_cover_mid,cloud_cover_high,temperature_2m,dew_point_2m';

/** Address of the weather of a flight. The position is rounded: the exact one stays on the device. */
export function createWeatherUrl(flight: Flight): string {
  const middle = flight.points[flight.points.length >> 1]!;
  const params = new URLSearchParams({
    latitude: roundToGrid(middle.latitude),
    longitude: roundToGrid(middle.longitude),
    hourly: VARIABLES,
    timeformat: 'unixtime',
    timezone: 'GMT',
    start_date: toDay(flight.startMs),
    // The hour after the end is needed too, and can be the first one of the next day.
    end_date: toDay(flight.endMs + HOUR_MS),
  });
  const isRecent = new Date(flight.startMs).getUTCFullYear() >= WEATHER_FIRST_YEAR;
  return `${isRecent ? WEATHER_URL : WEATHER_ARCHIVE_URL}?${params}`;
}

/** Loads the clouds of the place and day of a flight. */
export async function loadWeather(flight: Flight, highestM: number): Promise<WeatherSample[]> {
  const response = await fetch(createWeatherUrl(flight));
  if (!response.ok) {
    throw new Error(`Weather: ${response.status}`);
  }
  const samples = readWeather((await response.json()) as WeatherResponse, highestM);
  if (samples.length === 0) {
    throw new Error('Weather: no data');
  }
  return samples;
}

function roundToGrid(degrees: number): string {
  return (Math.round(degrees / WEATHER_GRID_DEG) * WEATHER_GRID_DEG).toFixed(1);
}

function toDay(timeMs: number): string {
  return new Date(timeMs).toISOString().slice(0, 10);
}
