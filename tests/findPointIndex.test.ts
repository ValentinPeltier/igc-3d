import { describe, expect, it } from 'vitest';
import { findPointIndex } from '../src/igc/findPointIndex';
import type { FlightPoint } from '../src/igc/types';

const points = [1000, 2000, 5000, 6000].map(
  (timeMs): FlightPoint => ({
    timeMs,
    latitude: 0,
    longitude: 0,
    altitude: 0,
    verticalSpeed: 0,
    groundSpeed: 0,
  }),
);

describe('findPointIndex', () => {
  it.each([
    ['the first point', 1000, 0],
    ['the last point', 6000, 3],
    ['a time between two points', 4999, 1],
    ['a time before the flight', 0, 0],
    ['a time after the flight', 9000, 3],
  ])('finds %s', (_name, timeMs, index) => {
    expect(findPointIndex(points, timeMs)).toBe(index);
  });
});
