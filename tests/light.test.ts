import { describe, expect, it } from 'vitest';
import { computeLighting } from '../src/sky/lighting';
import { findLightTime } from '../src/sky/lightTime';

const startMs = Date.parse('2026-12-29T19:00:00Z');

describe('findLightTime', () => {
  it('follows the flight', () => {
    expect(findLightTime({ startMs, hasDate: true }, startMs + 1000, null)).toBe(startMs + 1000);
  });

  it('takes the imposed hour of the device, on the day of the flight', () => {
    const time = new Date(findLightTime({ startMs, hasDate: true }, startMs, 6.5));
    expect([time.getHours(), time.getMinutes()]).toEqual([6, 30]);
    expect(time.getDate()).toBe(new Date(startMs).getDate());
  });

  it('uses a day of June without a date, at the same time of day', () => {
    const time = new Date(findLightTime({ startMs, hasDate: false }, startMs, null));
    expect(time.toISOString().slice(5)).toBe('06-21T19:00:00.000Z');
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
