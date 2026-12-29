import type { FlightPoint } from './types';

/** Returns the index of the last point at or before a time, or 0 before the first point. */
export function findPointIndex(points: readonly FlightPoint[], timeMs: number): number {
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (points[middle]!.timeMs <= timeMs) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  return low;
}
