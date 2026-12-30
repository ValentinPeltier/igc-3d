import { describe, expect, it } from 'vitest';
import { findCircleFlight } from '../src/ui/circleFlight';

describe('findCircleFlight', () => {
  it('stays on the circle, and looks along it', () => {
    for (const turned of [0, 1, 2.5, 4]) {
      const { position, yaw } = findCircleFlight(turned, 9, 0.3);
      expect(Math.hypot(position[0], position[1])).toBeCloseTo(9);
      const next = findCircleFlight(turned + 0.001, 9, 0.3).position;
      expect(Math.cos(yaw)).toBeCloseTo((next[0] - position[0]) / 0.009, 2);
      expect(Math.sin(yaw)).toBeCloseTo((next[1] - position[1]) / 0.009, 2);
    }
  });

  it('leans to the left, into its turn', () => {
    expect(findCircleFlight(0, 9, 0.3).roll).toBe(-0.3);
  });
});
