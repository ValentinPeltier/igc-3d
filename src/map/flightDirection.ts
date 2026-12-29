import { Cartesian3 } from 'cesium';
import { MIN_DIRECTION_SPEED } from '../config';

/**
 * Returns the direction of flight at each position, measured between its two neighbours.
 *
 * Below MIN_DIRECTION_SPEED the GPS noise hides the real direction: the last known one is kept.
 */
export function findDirections(
  positions: readonly Cartesian3[],
  timesMs: readonly number[],
): Cartesian3[] {
  const directions = positions.map((_, index) => measureDirection(positions, timesMs, index));
  let known = directions.find((direction) => direction !== null) ?? Cartesian3.UNIT_X;
  return directions.map((direction) => {
    known = direction ?? known;
    return known;
  });
}

function measureDirection(
  positions: readonly Cartesian3[],
  timesMs: readonly number[],
  index: number,
): Cartesian3 | null {
  const before = Math.max(index - 1, 0);
  const after = Math.min(index + 1, positions.length - 1);
  const move = Cartesian3.subtract(positions[after]!, positions[before]!, new Cartesian3());
  const seconds = (timesMs[after]! - timesMs[before]!) / 1000;
  const distance = Cartesian3.magnitude(move);
  if (distance === 0 || distance < MIN_DIRECTION_SPEED * seconds) {
    return null;
  }
  return Cartesian3.normalize(move, move);
}
