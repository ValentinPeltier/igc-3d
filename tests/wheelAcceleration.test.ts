import { describe, expect, it } from 'vitest';
import { createWheelAcceleration } from '../src/camera/wheelAcceleration';
import { WHEEL_MIN_GAIN } from '../src/config';

const NOTCH_PX = 100;

function turnWheel(notches: number, intervalMs: number): number[] {
  const accelerate = createWheelAcceleration();
  return Array.from({ length: notches }, (_, i) => accelerate(NOTCH_PX, i * intervalMs));
}

describe('createWheelAcceleration', () => {
  it('zooms gently for a single notch', () => {
    expect(turnWheel(1, 0)).toEqual([NOTCH_PX * WHEEL_MIN_GAIN]);
  });

  it('zooms more and more for quick notches, up to the full movement', () => {
    const quick = turnWheel(12, 50);
    expect(quick).toEqual(quick.toSorted((a, b) => a - b));
    expect(quick[11]).toBeGreaterThan(NOTCH_PX * 0.85);
    expect(quick[11]).toBeLessThanOrEqual(NOTCH_PX);
  });

  it('stays gentle for slow notches', () => {
    expect(turnWheel(10, 1500)[9]).toBeCloseTo(NOTCH_PX * WHEEL_MIN_GAIN, 0);
  });

  it('starts again gently when the direction changes', () => {
    const accelerate = createWheelAcceleration();
    for (let i = 0; i < 10; i += 1) {
      accelerate(NOTCH_PX, i * 50);
    }
    expect(accelerate(-NOTCH_PX, 500)).toBe(-NOTCH_PX * WHEEL_MIN_GAIN);
  });
});
