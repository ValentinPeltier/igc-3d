import { describe, expect, it } from 'vitest';
import { measurePair, recognizePair, turnBetween } from '../src/camera/fingers';

const START = [
  { x: 100, y: 300 },
  { x: 200, y: 300 },
] as const;
const move = (ax: number, ay: number, bx: number, by: number) =>
  [
    { x: 100 + ax, y: 300 + ay },
    { x: 200 + bx, y: 300 + by },
  ] as const;

describe('two fingers', () => {
  it('tilts only when both fingers slide up or down together', () => {
    expect(recognizePair(START, move(0, -20, 2, -18))).toBe('tilt');
    expect(recognizePair(START, move(0, -20, 0, 20))).toBe('transform');
    expect(recognizePair(START, move(-20, 0, 20, 0))).toBe('transform');
    expect(recognizePair(START, move(0, -40, 0, 0))).toBe('transform');
  });

  it('waits until the fingers have moved', () => {
    expect(recognizePair(START, move(2, 2, -1, 3))).toBeNull();
    expect(recognizePair(START, move(0, -15, 0, 0))).toBeNull();
  });

  it('measures the middle, the gap and the angle', () => {
    expect(measurePair(...START)).toEqual({ middle: { x: 150, y: 300 }, gap: 100, angle: 0 });
  });

  it('takes the shortest turn', () => {
    expect(turnBetween(3, -3)).toBeCloseTo(2 * Math.PI - 6);
  });
});
