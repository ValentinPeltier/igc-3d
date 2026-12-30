import { describe, expect, it } from 'vitest';
import { computeLighting } from '../src/sky/lighting';
import { findLightTime, findSunPositionTime } from '../src/sky/lightTime';

const startMs = Date.parse('2026-12-29T19:00:00Z');

describe('findLightTime', () => {
  it('follows the flight', () => {
    expect(findLightTime({ hasDate: true }, startMs + 1000)).toBe(startMs + 1000);
  });

  it('uses a day of June without a date, at the same time of day', () => {
    const time = new Date(findLightTime({ hasDate: false }, startMs));
    expect(time.toISOString().slice(5)).toBe('06-21T19:00:00.000Z');
  });
});

describe('findSunPositionTime', () => {
  it('puts the sun at its highest point in the middle, at any longitude', () => {
    expect(new Date(findSunPositionTime(0.5, 0)).toISOString()).toBe('2026-06-21T12:00:00.000Z');
    expect(new Date(findSunPositionTime(0.5, 90)).toISOString()).toBe('2026-06-21T06:00:00.000Z');
  });
});

describe('computeLighting', () => {
  it('is darker at night than by day, without being black', () => {
    const [night, day] = [-30, 50].map((height) => computeLighting(height, null));
    expect(night!.isNight).toBe(true);
    expect(day!.isNight).toBe(false);
    expect(night!.ambient).toBeLessThan(day!.ambient);
    expect(night!.ambient).toBeGreaterThan(0.25);
  });

  it('hides the sun under a covered sky', () => {
    const overcast = { low: 1, middle: 1, high: 0, baseM: 2000 };
    expect(computeLighting(50, overcast).direct).toBeLessThan(computeLighting(50, null).direct / 3);
  });
});
