import { describe, expect, it } from 'vitest';
import { measureZoomStep, zoomAngle } from '../src/camera/zoomSteps';
import { WHEEL_ZOOM_PX } from '../src/config';

const NOTCH = 100 / WHEEL_ZOOM_PX;

/** Moves of the camera for a few notches in a row, in metres. */
function turnWheel(distanceM: number, strength: number, notches: number): number[] {
  let distance = distanceM;
  return Array.from({ length: notches }, () => {
    const step = measureZoomStep(distance, strength);
    distance += step;
    return Math.abs(step);
  });
}

describe('measureZoomStep', () => {
  it('slows down on the way in, whatever the number of notches', () => {
    const steps = turnWheel(400, -NOTCH, 12);
    expect(steps).toEqual(steps.toSorted((a, b) => b - a));
    expect(measureZoomStep(10, -NOTCH)).toBeGreaterThan(-2);
  });

  it('speeds up on the way out', () => {
    const steps = turnWheel(50, NOTCH, 12);
    expect(steps).toEqual(steps.toSorted((a, b) => a - b));
  });

  it('zooms the same, whether the notches come one by one or all at once', () => {
    const oneByOne = turnWheel(1700, NOTCH, 60).reduce((sum, step) => sum + step, 0);
    expect(measureZoomStep(1700, 60 * NOTCH) / oneByOne).toBeCloseTo(1, 1);
  });

  it('covers a smaller share of the distance from far away', () => {
    const shareAt = (distance: number) => measureZoomStep(distance, NOTCH) / distance;
    expect(shareAt(100)).toBeCloseTo(0.18, 2);
    expect(shareAt(15_000)).toBeLessThan(shareAt(100) * 0.55);
    expect(measureZoomStep(200_000, NOTCH)).toBeLessThan(3000);
  });
});

describe('zoomAngle', () => {
  it('makes the picture as much larger at each step', () => {
    let angle = 2;
    for (let step = 0; step < 10; step += 1) {
      const next = zoomAngle(angle, -NOTCH);
      expect(Math.tan(angle / 2) / Math.tan(next / 2)).toBeCloseTo(Math.exp(NOTCH), 9);
      angle = next;
    }
  });
});
