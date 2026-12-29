import {
  GROUND_CLEARANCE_M,
  MAX_AUTO_OFFSET_M,
  MAX_OFFSET_CHANGE_SPEED,
  STATIONARY_MAX_MOVE_M,
  STATIONARY_PERIOD_S,
} from '../config';
import type { FlightPoint } from './types';

const METRES_PER_DEGREE = 111_320;

/**
 * Computes the offset to add to each altitude so that the flight starts and ends on the ground.
 *
 * GPS altitudes drift during a flight, so the offset slides from its value at takeoff to its value
 * at landing. It rises further where a point would still be underground. Ground heights may be
 * undefined where they are unknown, except at both ends. Returns null when no end is usable.
 */
export function computeAltitudeOffsets(
  points: readonly FlightPoint[],
  groundHeights: readonly (number | undefined)[],
): number[] | null {
  const required = points.map((point, i) => {
    const offset = (groundHeights[i] ?? Number.NaN) + GROUND_CLEARANCE_M - point.altitude;
    return Math.abs(offset) <= MAX_AUTO_OFFSET_M ? offset : null;
  });
  const ends = chooseEndOffsets(points, required);
  if (!ends) {
    return null;
  }

  const startMs = points[0]!.timeMs;
  const durationMs = points[points.length - 1]!.timeMs - startMs;
  const offsets = points.map((point, i) => {
    const ratio = (point.timeMs - startMs) / durationMs;
    const sliding = ends.start + (ends.end - ends.start) * ratio;
    return Math.max(sliding, required[i] ?? Number.NEGATIVE_INFINITY);
  });
  return limitChangeSpeed(points, offsets);
}

function chooseEndOffsets(
  points: readonly FlightPoint[],
  required: readonly (number | null)[],
): { start: number; end: number } | null {
  const start = required[0] ?? null;
  const end = required[required.length - 1] ?? null;
  if (start === null || end === null) {
    const known = start ?? end;
    return known === null ? null : { start: known, end: known };
  }
  // A recording may start or stop in the air: only an end that does not move is on the ground.
  const startsOnGround = isStationary(points);
  const endsOnGround = isStationary(points.toReversed());
  if (startsOnGround === endsOnGround) {
    const highest = Math.max(start, end);
    return startsOnGround ? { start, end } : { start: highest, end: highest };
  }
  const reference = startsOnGround ? start : end;
  return { start: reference, end: reference };
}

/** Tells whether the first seconds of the points stay in the same place. */
function isStationary(points: readonly FlightPoint[]): boolean {
  const first = points[0]!;
  const metresPerDegreeEast = METRES_PER_DEGREE * Math.cos((first.latitude * Math.PI) / 180);
  for (const point of points) {
    const north = (point.latitude - first.latitude) * METRES_PER_DEGREE;
    const east = (point.longitude - first.longitude) * metresPerDegreeEast;
    if (Math.hypot(north, east) > STATIONARY_MAX_MOVE_M) {
      return false;
    }
    if (Math.abs(point.timeMs - first.timeMs) >= STATIONARY_PERIOD_S * 1000) {
      return true;
    }
  }
  return true;
}

/** Raises the offsets around each peak, so that they never change faster than the allowed speed. */
function limitChangeSpeed(points: readonly FlightPoint[], offsets: number[]): number[] {
  const result = [...offsets];
  const raise = (index: number, neighbour: number) => {
    const seconds = Math.abs(points[index]!.timeMs - points[neighbour]!.timeMs) / 1000;
    const minimum = result[neighbour]! - seconds * MAX_OFFSET_CHANGE_SPEED;
    result[index] = Math.max(result[index]!, minimum);
  };
  for (let i = 1; i < result.length; i += 1) {
    raise(i, i - 1);
  }
  for (let i = result.length - 2; i >= 0; i -= 1) {
    raise(i, i + 1);
  }
  return result;
}
