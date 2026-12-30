import { describe, expect, it } from 'vitest';
import { MAX_BANK_DEG, MAX_PITCH_DEG } from '../src/config';
import { findTilts } from '../src/map/tilt';

const DEGREES = 180 / Math.PI;

function tiltsOf(count: number, read: (second: number) => { heading?: number; climb?: number }) {
  const seconds = Array.from({ length: count }, (_, second) => second);
  const points = seconds.map((second) => ({
    timeMs: second * 1000,
    groundSpeed: 10,
    verticalSpeed: read(second).climb ?? 0,
  }));
  return findTilts(points, seconds.map((second) => read(second).heading ?? 0)).map(
    ({ bank, pitch }) => ({ bank: bank * DEGREES, pitch: pitch * DEGREES }),
  );
}

describe('findTilts', () => {
  it('leans into a turn, on its side', () => {
    const circle = (second: number) => (2 * Math.PI * second) / 20;
    // The headings of a compass, which start again at 0 after the north.
    const right = tiltsOf(60, (second) => ({ heading: circle(second) % (2 * Math.PI) }));
    const left = tiltsOf(60, (second) => ({ heading: -circle(second) }));
    expect(right[30]!.bank).toBeCloseTo(17.8, 1);
    expect(left[30]!.bank).toBeCloseTo(-17.8, 1);
  });

  it('never leans more than the limit', () => {
    const tilts = tiltsOf(20, (second) => ({ heading: second * 1.5 }));
    expect(Math.max(...tilts.map(({ bank }) => bank))).toBeCloseTo(MAX_BANK_DEG);
  });

  it('stays level in a steady climb', () => {
    expect(tiltsOf(20, () => ({ climb: 4 }))[10]).toEqual({ bank: 0, pitch: 0 });
  });

  it('follows even a small change of vertical speed', () => {
    expect(tiltsOf(40, (second) => ({ climb: second * 0.1 }))[20]!.pitch).toBeGreaterThan(1);
  });

  it('lowers its nose when it leaves a thermal', () => {
    const tilts = tiltsOf(60, (second) => ({ climb: Math.max(Math.min(33 - second, 3), -1) }));
    expect(tilts[32]!.pitch).toBeLessThan(-4);
  });

  it('moves its nose a little after the change of vertical speed', () => {
    // It changes the most between 30 and 31 seconds.
    const pitches = tiltsOf(60, (second) => ({ climb: second > 30 ? 2 : 0 })).map(({ pitch }) => pitch);
    const highest = pitches.indexOf(Math.max(...pitches));
    expect(highest).toBeGreaterThan(31);
    expect(highest).toBeLessThan(34);
    expect(pitches[28]!).toBeLessThan(pitches[highest]! / 4);
  });

  it('never pitches more than the limit, up or down', () => {
    const pitches = tiltsOf(60, (second) => ({ climb: second < 20 || second > 40 ? -8 : 8 })).map(
      ({ pitch }) => pitch,
    );
    expect(Math.max(...pitches)).toBeCloseTo(MAX_PITCH_DEG);
    expect(Math.min(...pitches)).toBeCloseTo(-MAX_PITCH_DEG);
  });

  it('pitches gently: the owner found it too strong', () => {
    // From level flight to a good thermal, in 3 seconds.
    const pitches = tiltsOf(60, (second) => ({ climb: Math.min(Math.max(second - 30, 0), 3) })).map(
      ({ pitch }) => pitch,
    );
    expect(Math.max(...pitches)).toBeGreaterThan(8);
    expect(Math.max(...pitches)).toBeLessThan(12.01);
  });

  it('lifts its nose when it enters a thermal, then comes back', () => {
    const tilts = tiltsOf(60, (second) => ({ climb: Math.min(Math.max(second - 30, -1), 3) }));
    expect(tilts[31]!.pitch).toBeGreaterThan(4);
    expect(Math.abs(tilts[50]!.pitch)).toBeLessThan(0.1);
  });
});
