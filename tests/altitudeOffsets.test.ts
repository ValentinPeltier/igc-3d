import { describe, expect, it } from 'vitest';
import { GROUND_CLEARANCE_M } from '../src/config';
import { computeAltitudeOffsets } from '../src/igc/altitudeOffsets';
import type { FlightPoint } from '../src/igc/types';

/** Flight of 200 s heading east, which stays still during the first and last 20 s by default. */
function createFlight(readAltitude: (s: number) => number, moving = { start: 20, end: 180 }) {
  return Array.from({ length: 201 }, (_, s): FlightPoint => {
    const distance = 10 * Math.min(Math.max(s - moving.start, 0), moving.end - moving.start);
    return {
      timeMs: s * 1000,
      latitude: 0,
      longitude: distance / 111_320,
      altitude: readAltitude(s),
      verticalSpeed: 0,
    };
  });
}

function heightsAboveGround(points: FlightPoint[], ground: (number | undefined)[]): number[] {
  const offsets = computeAltitudeOffsets(points, ground)!;
  return points.map((point, i) => point.altitude + offsets[i]! - (ground[i] ?? 0));
}

describe('computeAltitudeOffsets', () => {
  it('puts both ends on the ground when the GPS altitude drifts', () => {
    // The ground is at 1000 m. The file is 30 m too high at takeoff, and 50 m too low at landing.
    const points = createFlight((s) => (s < 100 ? 1030 + s * 3 : 1330 - (s - 100) * 3.8));
    const heights = heightsAboveGround(points, points.map(() => 1000));
    expect(heights[0]).toBeCloseTo(GROUND_CLEARANCE_M, 6);
    expect(heights[200]).toBeCloseTo(GROUND_CLEARANCE_M, 6);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(GROUND_CLEARANCE_M - 1e-6);
  });

  it('stays above a ground that rises after takeoff', () => {
    const points = createFlight(() => 1000);
    const ground = points.map((_, s) => (s >= 30 && s <= 40 ? 1025 : 1000));
    const heights = heightsAboveGround(points, ground);
    expect(heights[0]).toBeCloseTo(GROUND_CLEARANCE_M, 6);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(GROUND_CLEARANCE_M - 1e-6);
  });

  it('ignores the landing when the recording stops in the air', () => {
    const points = createFlight(() => 1100, { start: 20, end: 1000 });
    const ground = points.map((_, s) => (s < 100 ? 1140 : 1000));
    const offsets = computeAltitudeOffsets(points, ground)!;
    expect(offsets[0]).toBeCloseTo(40 + GROUND_CLEARANCE_M, 6);
    expect(offsets[200]).toBeCloseTo(40 + GROUND_CLEARANCE_M, 6);
  });

  it('returns null when the ground is unknown or too far', () => {
    const points = createFlight(() => 1000);
    expect(computeAltitudeOffsets(points, points.map(() => undefined))).toBeNull();
    expect(computeAltitudeOffsets(points, points.map(() => 3000))).toBeNull();
  });
});
