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
    const stats = computeFlightStats(
      fly([0, 999], [0, 100], [10, 90], [10, 130], [10, 60], [0, 50], [1, 2000]),
    );
    expect(stats.durationS).toBe(4);
    expect(stats.distanceM).toBeCloseTo(30, 6);
    expect(stats.averageSpeed).toBeCloseTo(7.5, 6);
    expect(stats.maxSpeed).toBe(10);
    expect(stats.takeoffAltitude).toBe(100);
    expect(stats.landingAltitude).toBe(50);
    expect(stats.maxAltitude).toBe(130);
    expect(stats.maxAltitudeGain).toBe(40);
  });

  it('uses the whole recording when nothing flies', () => {
    expect(computeFlightStats(fly([0, 10], [1, 12], [0, 11])).durationS).toBe(2);
  });
});
