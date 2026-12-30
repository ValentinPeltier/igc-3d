import { Cartesian3 } from 'cesium';
import { describe, expect, it } from 'vitest';
import { findDirections } from '../src/map/flightDirection';

/** There, the horizontal plane is the one of x and y. */
const NORTH_POLE_M = 6_356_752;

function directionsOf(...xy: [number, number][]): number[][] {
  const positions = xy.map(([x, y]) => new Cartesian3(x, y, NORTH_POLE_M));
  const times = xy.map((_, index) => index * 1000);
  return findDirections(positions, times).map(({ x, y }) => [x, y]);
}

describe('findDirections', () => {
  it('averages the moves before and after a point', () => {
    const middle = directionsOf([0, 0], [10, 0], [10, 10])[1]!;
    expect(middle[0]).toBeCloseTo(Math.SQRT1_2);
    expect(middle[1]).toBeCloseTo(Math.SQRT1_2);
  });

  it('keeps the last direction while the paraglider does not move', () => {
    const directions = directionsOf([0, 0], [0, 10], [0, 10], [0, 10], [0.1, 10]);
    expect(directions[4]).toEqual(directions[1]);
  });

  it('uses the first known direction before the take-off', () => {
    expect(directionsOf([0, 0], [0, 0], [0, 0], [0, 10])[0]![1]).toBeCloseTo(1);
  });
});
