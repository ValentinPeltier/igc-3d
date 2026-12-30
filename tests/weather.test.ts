import { describe, expect, it } from 'vitest';
import type { Flight } from '../src/igc/types';
import { findCloudBase, findWeather, readWeather, createWeather } from '../src/sky/weather';
import { createWeatherUrl } from '../src/sky/weatherLoader';

const HOUR_MS = 3_600_000;

function createFlight(date: string): Flight {
  const startMs = Date.parse(`${date}T23:10:00Z`);
  const point = { latitude: 45.84739, longitude: 6.23458, altitude: 1500 };
  return {
    points: [{ ...point, timeMs: startMs, verticalSpeed: 0, groundSpeed: 0 }],
    startMs,
    endMs: startMs + HOUR_MS / 2,
    hasDate: true,
    details: {},
    altitudeSource: 'gps',
    warnings: [],
  };
}

describe('createWeatherUrl', () => {
  it('rounds the position, and asks for the hour after the flight', () => {
    const url = new URL(createWeatherUrl(createFlight('2026-07-12')));
    expect(url.host).toBe('historical-forecast-api.open-meteo.com');
    expect(url.searchParams.get('latitude')).toBe('45.8');
    expect(url.searchParams.get('longitude')).toBe('6.2');
    expect(url.searchParams.get('start_date')).toBe('2026-07-12');
    expect(url.searchParams.get('end_date')).toBe('2026-07-13');
    expect(url.href).not.toContain('45.847');
  });

  it('uses the archive for old flights', () => {
    expect(createWeatherUrl(createFlight('2012-07-12'))).toContain('archive-api.open-meteo.com');
  });
});

describe('readWeather', () => {
  it('leaves out the hours without data', () => {
    const samples = readWeather(
      {
        elevation: 500,
        hourly: {
          time: [0, 3600],
          cloud_cover_low: [50, null],
          cloud_cover_mid: [20, 20],
          cloud_cover_high: [0, 0],
          temperature_2m: [20, 20],
          dew_point_2m: [10, 10],
        },
      },
      1500,
    );
    expect(samples).toEqual([
      { timeMs: 0, low: 0.5, middle: 0.2, high: 0, baseM: 1750 },
    ]);
  });
});

describe('findCloudBase', () => {
  it('stays above the flight', () => {
    expect(findCloudBase(500, 8, 2400)).toBe(2550);
  });

  it('lets the flight go above the fog', () => {
    expect(findCloudBase(300, 0.5, 2400)).toBe(450);
  });
});

describe('findWeather', () => {
  const sample = { middle: 0, high: 0, baseM: 2000 };
  const samples = [
    { ...sample, timeMs: 0, low: 0 },
    { ...sample, timeMs: HOUR_MS, low: 1 },
  ];

  it('changes smoothly between two hours', () => {
    expect(findWeather(samples, HOUR_MS / 4)!.low).toBeCloseTo(0.25);
  });

  it('keeps the first and last hours outside of them', () => {
    expect(findWeather(samples, -1)!.low).toBe(0);
    expect(findWeather(samples, 2 * HOUR_MS)!.low).toBe(1);
    expect(findWeather([], 0)).toBeNull();
  });
});

describe('createWeather', () => {
  it('goes smoothly from a clear sky to a closed one', () => {
    expect(createWeather(0)).toBeNull();
    expect(createWeather(30)).toMatchObject({ low: 0.3, middle: 0 });
    expect(createWeather(75)).toMatchObject({ low: 0.75, middle: 0.5 });
    expect(createWeather(100)).toMatchObject({ low: 1, middle: 1 });
  });
});
