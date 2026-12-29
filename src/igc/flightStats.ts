import { FLYING_SPEED, GROUND_SPEED } from '../config';
import { accumulateDistances } from './distance';
import type { FlightPoint } from './types';

/** Summary of a flight, from take-off to landing. Metres, seconds and m/s. */
export interface FlightStats {
  durationS: number;
  distanceM: number;
  averageSpeed: number;
  maxSpeed: number;
  maxAltitude: number;
  takeoffAltitude: number;
  landingAltitude: number;
  /** Highest climb from a low point to a later one. */
  maxAltitudeGain: number;
  maxClimb: number;
  maxSink: number;
}

/** Computes the statistics of a flight, without the time spent on the ground. */
export function computeFlightStats(points: readonly FlightPoint[]): FlightStats {
  const flown = keepFlown(points);
  const first = flown[0]!;
  const last = flown[flown.length - 1]!;
  const durationS = (last.timeMs - first.timeMs) / 1000;
  const distanceM = accumulateDistances(flown).at(-1)!;
  const verticalSpeeds = flown.map((point) => point.verticalSpeed);
  return {
    durationS,
    distanceM,
    averageSpeed: durationS > 0 ? distanceM / durationS : 0,
    maxSpeed: findMax(flown.map((point) => point.groundSpeed)),
    maxAltitude: findMax(flown.map((point) => point.altitude)),
    takeoffAltitude: first.altitude,
    landingAltitude: last.altitude,
    maxAltitudeGain: findMaxGain(flown),
    maxClimb: Math.max(findMax(verticalSpeeds), 0),
    maxSink: Math.min(-findMax(verticalSpeeds.map((speed) => -speed)), 0),
  };
}

/** Removes the points before take-off and after landing, or none when the flight is not found. */
function keepFlown(points: readonly FlightPoint[]): readonly FlightPoint[] {
  const isFlying = (point: FlightPoint) => point.groundSpeed >= FLYING_SPEED;
  let start = points.findIndex(isFlying);
  let end = points.findLastIndex(isFlying);
  if (end <= start) {
    return points;
  }
  while (start > 0 && points[start]!.groundSpeed > GROUND_SPEED) {
    start -= 1;
  }
  while (end < points.length - 1 && points[end]!.groundSpeed > GROUND_SPEED) {
    end += 1;
  }
  return points.slice(start, end + 1);
}

function findMaxGain(points: readonly FlightPoint[]): number {
  let lowest = Number.POSITIVE_INFINITY;
  let gain = 0;
  for (const { altitude } of points) {
    lowest = Math.min(lowest, altitude);
    gain = Math.max(gain, altitude - lowest);
  }
  return gain;
}

/** Math.max with a spread argument fails on very long flights. */
function findMax(values: readonly number[]): number {
  return values.reduce((max, value) => Math.max(max, value), Number.NEGATIVE_INFINITY);
}
