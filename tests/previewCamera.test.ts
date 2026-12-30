import { describe, expect, it } from 'vitest';
import { type Orbit, pan, placeCamera, turn, zoom } from '../src/ui/previewCamera';

const ORBIT: Orbit = { target: [0, 0, 0], heading: 0, pitch: 0, range: 10 };

describe('the camera of the preview', () => {
  it('looks at its target from its distance', () => {
    const { position, direction } = placeCamera(ORBIT);
    position.forEach((value, axis) => expect(value).toBeCloseTo([0, -10, 0][axis]!));
    direction.forEach((value, axis) => expect(value).toBeCloseTo([0, 1, 0][axis]!));
  });

  it('never turns over the top', () => {
    expect(turn(ORBIT, 1, 10).pitch).toBeLessThan(Math.PI / 2);
  });

  it('zooms within its limits', () => {
    expect(zoom(ORBIT, 0.01, { min: 1, max: 20 }).range).toBe(1);
    expect(zoom(ORBIT, 100, { min: 1, max: 20 }).range).toBe(20);
  });

  it('moves the target against the pointer, not too far', () => {
    const [x, , z] = pan(ORBIT, [0.1, 0.1], Math.PI / 2, ORBIT.target, 100).target;
    expect(x).toBeCloseTo(-2);
    expect(z).toBeCloseTo(2);
    expect(pan(ORBIT, [-10, 0], Math.PI / 2, ORBIT.target, 3).target[0]).toBe(3);
  });
});
