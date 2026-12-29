import { describe, expect, it } from 'vitest';
import { DEFAULT_SMOOTHING } from '../src/config';
import { type AltitudeSample, smoothAltitudeSpikes } from '../src/igc/smoothAltitude';

/** One sample per second, from a list of vertical speeds in m/s. */
function flightFrom(speeds: number[]): AltitudeSample[] {
  let altitude = 1500;
  return [0, ...speeds].map((speed, second) => {
    altitude += speed;
    return { timeMs: second * 1000, altitude };
  });
}

function addErrors(samples: AltitudeSample[], start: number, errors: number[]): AltitudeSample[] {
  return samples.map((sample, i) => ({
    ...sample,
    altitude: sample.altitude + (errors[i - start] ?? 0),
  }));
}

function largestGap(a: AltitudeSample[], b: AltitudeSample[]): number {
  return Math.max(...a.map((sample, i) => Math.abs(sample.altitude - b[i]!.altitude)));
}

const smooth = (samples: AltitudeSample[]) =>
  smoothAltitudeSpikes(samples, DEFAULT_SMOOTHING.spikeMinSpeedChange);
const steady = (speed: number, seconds: number) => Array<number>(seconds).fill(speed);
// Shape seen in real files: a sudden jump, then a slower and slower return.
const SLOW_RETURN = [160, 100, 66, 45, 32, 22, 15, 10, 6, 4, 2, 1];

describe('smoothAltitudeSpikes', () => {
  it.each([
    ['upwards', 1],
    ['downwards', -1],
  ])('removes a jump %s with a slow return', (_name, sign) => {
    const real = flightFrom([...steady(2, 20), ...steady(-1, 40)]);
    const errors = SLOW_RETURN.map((error) => error * sign);
    const smoothed = smooth(addErrors(real, 30, errors));
    expect(largestGap(smoothed, real)).toBeLessThan(5);
  });

  it('removes a single wrong point and two errors in a row', () => {
    const real = flightFrom(steady(1, 60));
    const withErrors = addErrors(addErrors(real, 20, [-70]), 25, [-70, -45, -30, -20, -12, -6]);
    expect(largestGap(smooth(withErrors), real)).toBeLessThan(5);
  });

  it('keeps a real spiral dive', () => {
    const entry = [-3, -6, -9, -12, -15];
    const dive = [...steady(-1, 20), ...entry, ...steady(-16, 20), ...entry.toReversed()];
    const real = flightFrom([...dive, ...steady(-1, 20)]);
    expect(smooth(real)).toEqual(real);
  });

  it('keeps the altitude when it never comes back', () => {
    const real = addErrors(flightFrom(steady(0, 60)), 30, steady(200, 31));
    expect(smooth(real)).toEqual(real);
  });

  it('accepts very short flights', () => {
    const real = flightFrom([1]);
    expect(smooth(real)).toEqual(real);
  });
});
