import {
  MAX_BANK_DEG,
  MAX_PITCH_DEG,
  PITCH_MIN_ACCELERATION,
  PITCH_PER_ACCELERATION,
  TILT_SMOOTHING_S,
} from '../config';
import type { FlightPoint } from '../igc/types';

const GRAVITY = 9.81; // m/s²
const RADIANS_PER_DEGREE = Math.PI / 180;

/** How the paraglider leans, in radians. */
export interface Tilt {
  bank: number; // positive to the right
  pitch: number; // positive nose up
}

type Motion = Pick<FlightPoint, 'timeMs' | 'groundSpeed' | 'verticalSpeed'>;

/**
 * Returns how the paraglider leans at each point. It leans into the turns, as much as their speed asks for.
 * It stays level while it climbs or sinks: only a large change of vertical speed lifts or lowers its nose.
 */
export function findTilts(points: readonly Motion[], headings: readonly number[]): Tilt[] {
  const times = points.map((point) => point.timeMs / 1000);
  const climbs = points.map((point) => point.verticalSpeed);
  const turnRates = smooth(measureRates(unwind(headings), times), times);
  const accelerations = smooth(measureRates(climbs, times), times);
  return points.map(({ groundSpeed }, index) => ({
    bank: limit(Math.atan((groundSpeed * turnRates[index]!) / GRAVITY), MAX_BANK_DEG),
    pitch: limit(findPitch(accelerations[index]!), MAX_PITCH_DEG),
  }));
}

function findPitch(acceleration: number): number {
  const excess = Math.max(Math.abs(acceleration) - PITCH_MIN_ACCELERATION, 0);
  return Math.sign(acceleration) * excess * PITCH_PER_ACCELERATION * RADIANS_PER_DEGREE;
}

/** Makes the angles continuous, without a jump at the north. */
function unwind(angles: readonly number[]): number[] {
  let total = angles[0] ?? 0;
  return angles.map((angle, index) => {
    const turn = angle - (angles[index - 1] ?? angle);
    total += Math.atan2(Math.sin(turn), Math.cos(turn));
    return total;
  });
}

/** Change per second of each value, between its two neighbours. */
function measureRates(values: readonly number[], times: readonly number[]): number[] {
  return values.map((_, index) => {
    const before = Math.max(index - 1, 0);
    const after = Math.min(index + 1, values.length - 1);
    const seconds = times[after]! - times[before]!;
    return seconds > 0 ? (values[after]! - values[before]!) / seconds : 0;
  });
}

/** Average of the close values, which count more, following a Gaussian curve. */
function smooth(values: readonly number[], times: readonly number[]): number[] {
  const reach = TILT_SMOOTHING_S * 3;
  let from = 0;
  return values.map((_, index) => {
    const time = times[index]!;
    while (times[from]! < time - reach) {
      from += 1;
    }
    let sum = 0;
    let total = 0;
    for (let other = from; other < values.length && times[other]! <= time + reach; other += 1) {
      const weight = Math.exp(-0.5 * ((times[other]! - time) / TILT_SMOOTHING_S) ** 2);
      sum += weight * values[other]!;
      total += weight;
    }
    return sum / total;
  });
}

function limit(angle: number, maxDeg: number): number {
  const max = maxDeg * RADIANS_PER_DEGREE;
  return Math.min(Math.max(angle, -max), max);
}
