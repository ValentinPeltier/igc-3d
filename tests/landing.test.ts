import { describe, expect, it } from 'vitest';
import { findLanding, findTakeoff } from '../src/igc/landing';
import type { FlightPoint } from '../src/igc/types';

/** Points one second apart, from [duration, ground speed, vertical speed] periods. */
function record(...periods: [number, number, number][]): FlightPoint[] {
  let altitude = 1000;
  return periods
    .flatMap(([seconds, groundSpeed, verticalSpeed]) =>
      Array.from({ length: seconds }, () => ({ groundSpeed, verticalSpeed })),
    )
    .map((speeds, index) => {
      altitude += speeds.verticalSpeed;
      return { timeMs: index * 1000, latitude: 0, longitude: 0, altitude, ...speeds };
    });
}

describe('findLanding', () => {
  it('stops before the pilot walks away', () => {
    expect(findLanding(record([100, 9, -1], [20, 0.5, 0], [60, 2.2, -0.2], [30, 0, 0]))).toBe(100);
  });

  it('keeps a slow final glide against the wind', () => {
    const landing = findLanding(record([100, 9, -1], [40, 1, -1.2], [60, 1.5, 0]));
    expect(landing).toBeGreaterThanOrEqual(135);
    expect(landing).toBeLessThanOrEqual(144);
  });

  it('keeps a flight that nearly stops against the wind and flies on', () => {
    expect(findLanding(record([50, 9, -1], [120, 0.5, 0], [50, 9, -1], [40, 1, 0]))).toBe(220);
  });

  it('ignores a short GPS error on the ground', () => {
    expect(findLanding(record([100, 9, -1], [40, 0, 0], [4, 12, 0], [40, 0, 0]))).toBe(100);
  });

  it('keeps everything when the recording stops in flight, or never flies', () => {
    expect(findLanding(record([100, 9, -1]))).toBe(99);
    expect(findLanding(record([100, 1, 0]))).toBe(99);
  });
});

describe('findTakeoff', () => {
  it('removes the wait on the ground, but keeps the run', () => {
    expect(findTakeoff(record([40, 0, 0], [5, 3, 0], [100, 9, -1]))).toBe(39);
  });

  it('keeps a recording begun in flight', () => {
    expect(findTakeoff(record([100, 9, -1]))).toBe(0);
  });
});
