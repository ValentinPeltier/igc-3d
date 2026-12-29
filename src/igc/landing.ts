import {
  FLYING_SPEED,
  FLYING_VERTICAL_SPEED,
  GROUND_SPEED,
  LANDING_WINDOW_S,
  MIN_FLYING_S,
} from '../config';
import type { FlightPoint } from './types';

/**
 * Finds the point where the pilot lands, or the last point when the recording stops in flight.
 *
 * A paraglider in flight goes fast, or keeps changing altitude when it faces a strong wind. The
 * landing is the end of the last period like this. The altitude alone would not be enough: the GPS
 * can drift by several metres while the pilot stands still.
 */
export function findLanding(points: readonly FlightPoint[]): number {
  const lastIndex = points.length - 1;
  const isFlying = createFlyingTest(points);
  for (let end = lastIndex; end > 0; end -= 1) {
    if (!isFlying(end)) {
      continue;
    }
    let start = end;
    while (start > 0 && isFlying(start - 1)) {
      start -= 1;
    }
    // Shorter periods are errors of the GPS on the ground.
    if (points[end]!.timeMs - points[start]!.timeMs >= MIN_FLYING_S * 1000) {
      return findStop(points, end);
    }
    end = start;
  }
  return lastIndex;
}

/** Finds the point where the pilot starts to run, or the first point of a recording begun in flight. */
export function findTakeoff(points: readonly FlightPoint[]): number {
  // A take-off is a landing seen backwards.
  const reversed = points.map((point) => ({ ...point, timeMs: -point.timeMs })).reverse();
  return points.length - 1 - findLanding(reversed);
}

/** The pilot still runs or glides for a moment after the last point that is surely in flight. */
function findStop(points: readonly FlightPoint[], from: number): number {
  let index = from;
  while (index < points.length - 1 && points[index]!.groundSpeed > GROUND_SPEED) {
    index += 1;
  }
  return index;
}

function createFlyingTest(points: readonly FlightPoint[]): (index: number) => boolean {
  const halfWindowMs = (LANDING_WINDOW_S * 1000) / 2;
  const isFlying = points.map((point, index) => {
    if (point.groundSpeed >= FLYING_SPEED) {
      return true;
    }
    let [from, to] = [index, index];
    while (from > 0 && points[from]!.timeMs > point.timeMs - halfWindowMs) {
      from -= 1;
    }
    while (to < points.length - 1 && points[to]!.timeMs < point.timeMs + halfWindowMs) {
      to += 1;
    }
    const seconds = Math.max((points[to]!.timeMs - points[from]!.timeMs) / 1000, LANDING_WINDOW_S);
    const climbed = points[to]!.altitude - points[from]!.altitude;
    return Math.abs(climbed) / seconds >= FLYING_VERTICAL_SPEED;
  });
  return (index) => isFlying[index]!;
}
