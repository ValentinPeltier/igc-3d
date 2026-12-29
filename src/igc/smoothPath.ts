import { METRES_PER_DEGREE } from './distance';
import type { Smoothing } from './types';

/** A position at a given time, in milliseconds, degrees and metres. */
export interface PathPoint {
  timeMs: number;
  latitude: number;
  longitude: number;
  altitude: number;
}

type PathSmoothing = Pick<Smoothing, 'pathSeconds' | 'pathMaxShiftM'>;

/** A parabola needs at least 3 points, and more to smooth anything. */
const MIN_WINDOW_POINTS = 5;

/**
 * Removes the small jolts of the path.
 *
 * IGC files round positions to a grid of about 2 m and altitudes to 1 m, which draws stairs at low
 * speed. Each point moves to the parabola that best fits its neighbours, which keeps the real turns
 * better than an average.
 */
export function smoothPath<T extends PathPoint>(
  points: readonly T[],
  smoothing: PathSmoothing,
): T[] {
  const windowMs = smoothing.pathSeconds * 3 * 1000;
  let from = 0;
  let to = 0;
  return points.map((point) => {
    while (points[from]!.timeMs < point.timeMs - windowMs) {
      from += 1;
    }
    while (to + 1 < points.length && points[to + 1]!.timeMs <= point.timeMs + windowMs) {
      to += 1;
    }
    const neighbours = points.slice(from, to + 1);
    return neighbours.length < MIN_WINDOW_POINTS ? point : smoothPoint(point, neighbours, smoothing);
  });
}

function smoothPoint<T extends PathPoint>(
  point: T,
  neighbours: readonly T[],
  { pathSeconds, pathMaxShiftM }: PathSmoothing,
): T {
  const times = neighbours.map((n) => (n.timeMs - point.timeMs) / 1000);
  const weights = computeWeights(times, pathSeconds);
  const shift = (read: (p: PathPoint) => number) =>
    neighbours.reduce((sum, n, i) => sum + weights[i]! * (read(n) - read(point)), 0);

  const north = shift((p) => p.latitude) * METRES_PER_DEGREE;
  const metresPerDegreeEast = METRES_PER_DEGREE * Math.cos((point.latitude * Math.PI) / 180);
  const east = shift((p) => p.longitude) * metresPerDegreeEast;
  const up = shift((p) => p.altitude);
  const distance = Math.hypot(north, east);
  const limit = distance > pathMaxShiftM ? pathMaxShiftM / distance : 1;
  return {
    ...point,
    latitude: point.latitude + (north * limit) / METRES_PER_DEGREE,
    longitude: point.longitude + (east * limit) / metresPerDegreeEast,
    altitude: point.altitude + Math.min(Math.max(up, -pathMaxShiftM), pathMaxShiftM),
  };
}

/**
 * Weights that give, at time 0, the value of the parabola fitted to samples at the given times.
 * Close samples count more, following a Gaussian curve.
 */
function computeWeights(times: number[], widthS: number): number[] {
  const gaussian = times.map((time) => Math.exp(-0.5 * (time / widthS) ** 2));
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
