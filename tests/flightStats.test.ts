import { describe, expect, it } from 'vitest';
import { METRES_PER_DEGREE } from '../src/igc/distance';
import { computeFlightStats } from '../src/igc/flightStats';
import type { FlightPoint } from '../src/igc/types';

/** Points one second apart, heading north, from [ground speed, altitude] pairs. */
function fly(...steps: [number, number][]): FlightPoint[] {
  let latitude = 0;
  return steps.map(([groundSpeed, altitude], index) => {
    latitude += groundSpeed / METRES_PER_DEGREE;
    return { timeMs: index * 1000, latitude, longitude: 0, altitude, verticalSpeed: 0, groundSpeed };
  });
}

describe('computeFlightStats', () => {
  it('ignores the time spent on the ground', () => {
    const glide = Array<[number, number]>(10).fill([10, 102]);
    const walk = Array<[number, number]>(20).fill([1, 99]);
    const stats = computeFlightStats(
      fly([0, 999], [0, 100], [10, 98], ...glide, [10, 100], [0, 99], ...walk),
    );
    expect(stats.durationS).toBe(13);
    expect(stats.distanceM).toBeCloseTo(120, 6);
    expect(stats.averageSpeed).toBeCloseTo(120 / 13, 6);
    expect(stats.maxSpeed).toBe(10);
    expect(stats.takeoffAltitude).toBe(100);
    expect(stats.landingAltitude).toBe(99);
    expect(stats.maxAltitude).toBe(102);
    expect(stats.maxAltitudeGain).toBe(4);
  });

  it('uses the whole recording when nothing flies', () => {
    expect(computeFlightStats(fly([0, 10], [1, 12], [0, 11])).durationS).toBe(2);
  });
});
