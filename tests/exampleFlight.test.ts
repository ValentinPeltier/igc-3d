import { describe, expect, it } from 'vitest';
import { computeFlightStats } from '../src/igc/flightStats';
import { parseIgc } from '../src/igc/parseIgc';
import { prepareFlight } from '../src/igc/prepareFlight';
import example from '../public/flights/example.igc?raw';

describe('example flight', () => {
  it('is a clean flight from take-off to landing', () => {
    const flight = prepareFlight(parseIgc(example));
    const stats = computeFlightStats(flight.points);
    expect(flight.warnings).toEqual([]);
    expect(stats.takeoffAltitude).toBeCloseTo(1268, -1);
    expect(stats.landingAltitude).toBeCloseTo(467, -1);
    // Short, with strong thermals and a gentle spiral.
    expect(stats.durationS).toBeLessThan(3600);
    expect(stats.maxClimb).toBeGreaterThan(5);
    expect(stats.maxClimb).toBeLessThan(8);
    expect(stats.maxSink).toBeGreaterThan(-7);
  });
});
