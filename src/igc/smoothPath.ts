import { PATH_MAX_SHIFT_M, PATH_SMOOTHING_S } from '../config';

/** A position at a given time, in milliseconds, degrees and metres. */
export interface PathPoint {
  timeMs: number;
  latitude: number;
  longitude: number;
  altitude: number;
}

const METRES_PER_DEGREE = 111_320;
const WINDOW_MS = PATH_SMOOTHING_S * 3 * 1000;
/** A parabola needs at least 3 points, and more to smooth anything. */
const MIN_WINDOW_POINTS = 5;

/**
 * Removes the small jolts of the path.
 *
 * IGC files round positions to a grid of about 2 m and altitudes to 1 m, which draws stairs at low
 * speed. Each point moves to the parabola that best fits its neighbours, which keeps the real turns
 * better than an average.
 */
export function smoothPath<T extends PathPoint>(points: readonly T[]): T[] {
  let from = 0;
  let to = 0;
  return points.map((point) => {
    while (points[from]!.timeMs < point.timeMs - WINDOW_MS) {
      from += 1;
    }
    while (to + 1 < points.length && points[to + 1]!.timeMs <= point.timeMs + WINDOW_MS) {
      to += 1;
    }
    const neighbours = points.slice(from, to + 1);
    return neighbours.length < MIN_WINDOW_POINTS ? point : smoothPoint(point, neighbours);
  });
}

function smoothPoint<T extends PathPoint>(point: T, neighbours: readonly T[]): T {
  const weights = computeWeights(neighbours.map((n) => (n.timeMs - point.timeMs) / 1000));
  const shift = (read: (p: PathPoint) => number) =>
    neighbours.reduce((sum, n, i) => sum + weights[i]! * (read(n) - read(point)), 0);

  const north = shift((p) => p.latitude) * METRES_PER_DEGREE;
  const metresPerDegreeEast = METRES_PER_DEGREE * Math.cos((point.latitude * Math.PI) / 180);
  const east = shift((p) => p.longitude) * metresPerDegreeEast;
  const up = shift((p) => p.altitude);
  const distance = Math.hypot(north, east);
  const limit = distance > PATH_MAX_SHIFT_M ? PATH_MAX_SHIFT_M / distance : 1;
  return {
    ...point,
    latitude: point.latitude + (north * limit) / METRES_PER_DEGREE,
    longitude: point.longitude + (east * limit) / metresPerDegreeEast,
    altitude: point.altitude + Math.min(Math.max(up, -PATH_MAX_SHIFT_M), PATH_MAX_SHIFT_M),
  };
}

/**
 * Weights that give, at time 0, the value of the parabola fitted to samples at the given times.
 * Close samples count more, following a Gaussian curve.
 */
function computeWeights(times: number[]): number[] {
  const gaussian = times.map((time) => Math.exp(-0.5 * (time / PATH_SMOOTHING_S) ** 2));
  const moment = (power: number) =>
    times.reduce((sum, time, i) => sum + gaussian[i]! * time ** power, 0);
  const [m0, m1, m2, m3, m4] = [0, 1, 2, 3, 4].map(moment) as [
    number,
    number,
    number,
    number,
    number,
  ];
  // First row of the inverse of the 3 x 3 least squares matrix.
  const a = m2 * m4 - m3 * m3;
  const b = m2 * m3 - m1 * m4;
  const c = m1 * m3 - m2 * m2;
  const determinant = m0 * a + m1 * b + m2 * c;
  return times.map((time, i) => (gaussian[i]! * (a + b * time + c * time * time)) / determinant);
}
