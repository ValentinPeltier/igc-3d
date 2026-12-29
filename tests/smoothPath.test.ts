import { describe, expect, it } from 'vitest';
import { DEFAULT_SMOOTHING } from '../src/config';
import { type PathPoint, smoothPath } from '../src/igc/smoothPath';

const METRES_PER_DEGREE = 111_320;

/** Path near the equator, one point per second, from positions in metres. */
function pathFrom(count: number, locate: (second: number) => [number, number, number]) {
  return Array.from({ length: count }, (_, second): PathPoint => {
    const [x, y, altitude] = locate(second);
    const longitude = x / METRES_PER_DEGREE;
    return { timeMs: second * 1000, longitude, latitude: y / METRES_PER_DEGREE, altitude };
  });
}

function round(points: PathPoint[]): PathPoint[] {
  const toGrid = (degrees: number) => Math.round(degrees * 60000) / 60000;
  return points.map((point) => ({
    ...point,
    latitude: toGrid(point.latitude),
    longitude: toGrid(point.longitude),
    altitude: Math.round(point.altitude),
  }));
}

function distances(a: PathPoint[], b: PathPoint[]): number[] {
  return a.map(
    (p, i) =>
      Math.hypot(p.latitude - b[i]!.latitude, p.longitude - b[i]!.longitude) * METRES_PER_DEGREE,
  );
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

describe('smoothPath', () => {
  it('leaves a regular path unchanged', () => {
    const path = pathFrom(30, (s) => [8 * s, 3 * s, 1000 - s]);
    const smoothed = smoothPath(path, DEFAULT_SMOOTHING);
    expect(Math.max(...distances(smoothed, path))).toBeLessThan(0.001);
    expect(smoothed[29]!.altitude).toBeCloseTo(971, 6);
  });

  it('halves the rounding error of a slow walk', () => {
    const real = pathFrom(100, (s) => [1.1 * s, 0.7 * s, 200 + 0.3 * s]);
    const recorded = round(real);
    const before = mean(distances(recorded, real));
    expect(mean(distances(smoothPath(recorded, DEFAULT_SMOOTHING), real))).toBeLessThan(before / 2);
  });

  it('keeps the size of a tight turn', () => {
    const real = pathFrom(60, (s) => [20 * Math.cos(s / 2), 20 * Math.sin(s / 2), 1000]);
    expect(Math.max(...distances(smoothPath(real, DEFAULT_SMOOTHING), real))).toBeLessThanOrEqual(3.001);
  });

  it('keeps isolated points and very short flights', () => {
    const path = pathFrom(3, (s) => [s * s, s, 1000]);
    expect(smoothPath(path, DEFAULT_SMOOTHING)).toEqual(path);
  });
});
