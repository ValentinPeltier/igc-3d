import { describe, expect, it } from 'vitest';
import { AppError } from '../src/errors';
import { parseIgc } from '../src/igc/parseIgc';
import { prepareFlight } from '../src/igc/prepareFlight';
import shortFlight from './fixtures/short-flight.igc?raw';

const DATE = 'HFDTE290726';

function record(time: string, gpsAltitude = '01250'): string {
  return `B${time}4547500N00613000EA01200${gpsAltitude}`;
}

function prepare(...lines: string[]) {
  return prepareFlight(parseIgc(lines.join('\n')));
}

describe('prepareFlight', () => {
  it('uses the date of the header', () => {
    const flight = prepareFlight(parseIgc(shortFlight));
    expect(flight.startMs).toBe(Date.UTC(2026, 6, 29, 10, 0, 0));
    expect(flight.endMs).toBe(Date.UTC(2026, 6, 29, 10, 0, 5));
    expect(flight.details.pilot).toBe('Jean Dupont');
    expect(flight.altitudeSource).toBe('gps');
    expect(flight.warnings).toEqual([]);
  });

  it('handles midnight', () => {
    const { points } = prepare(DATE, record('235959'), record('000001'));
    expect(points[1]!.timeMs - points[0]!.timeMs).toBe(2000);
  });

  it('keeps a single point per second', () => {
    const { points } = prepare(DATE, record('100000'), record('100000'), record('100001'));
    expect(points).toHaveLength(2);
  });

  it('falls back to the pressure altitude', () => {
    const flight = prepare(DATE, record('100000', '00000'), record('100001', '00000'));
    expect(flight.altitudeSource).toBe('pressure');
    expect(flight.points[0]!.altitude).toBe(1200);
    expect(flight.warnings).toContainEqual({ key: 'warnings.pressureAltitudeUsed' });
  });

  it('computes the vertical speed', () => {
    for (const point of prepareFlight(parseIgc(shortFlight)).points) {
      expect(point.verticalSpeed).toBeCloseTo(2, 2);
    }
  });

  it('uses January 1st, 2000 when there is no date', () => {
    const flight = prepare(record('000000'), record('000001'));
    expect(flight.startMs).toBe(Date.UTC(2000, 0, 1));
    expect(flight.warnings).toContainEqual({ key: 'warnings.missingDate' });
  });

  it('reports a single skipped line', () => {
    const flight = prepare(DATE, record('100000'), 'B1000', record('100001'));
    expect(flight.warnings).toContainEqual({ key: 'warnings.skippedLine' });
  });

  it('reports the skipped lines', () => {
    const flight = prepare(DATE, record('100000'), 'B1000', 'B1001', record('100001'));
    expect(flight.warnings).toContainEqual({ key: 'warnings.skippedLines', params: { count: 2 } });
  });

  it('throws when fewer than two points remain', () => {
    const run = () => prepare(DATE, record('100000'), record('100000'));
    expect(run).toThrow(AppError);
    expect(run).toThrow('errors.notEnoughPoints');
  });
});
