import { describe, expect, it } from 'vitest';
import { moveToward, type Orbit, pan, placeCamera, turn, zoom } from '../src/ui/previewCamera';

const ORBIT: Orbit = { target: [0, 0, 0], heading: 0, pitch: 0, range: 10 };

describe('the camera of the preview', () => {
  it('looks at its target from its distance', () => {
    const { position, direction } = placeCamera(ORBIT);
    position.forEach((value, axis) => expect(value).toBeCloseTo([0, -10, 0][axis]!));
    direction.forEach((value, axis) => expect(value).toBeCloseTo([0, 1, 0][axis]!));
  });

  it('goes from a view to another by the shortest way round', () => {
    const from: Orbit = { ...ORBIT, heading: 0.1 };
    const to: Orbit = { target: [2, 0, 4], heading: 2 * Math.PI - 0.1, pitch: -1, range: 40 };
    expect(moveToward(from, to, 0)).toEqual(from);
    const half = moveToward(from, to, 0.5);
    expect(half.heading).toBeCloseTo(0);
    expect(half.range).toBeCloseTo(20);
    expect(half.target).toEqual([1, 0, 2]);
    expect(moveToward(from, to, 2).range).toBeCloseTo(40);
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
