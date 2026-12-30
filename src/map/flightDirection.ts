import { Cartesian3, Matrix4, Transforms } from 'cesium';
import { MIN_DIRECTION_SPEED } from '../config';

/**
 * Returns the horizontal direction of flight at each position, measured between its two neighbours.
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

/** Angle of a direction from the north, turning to the east. */
export function measureHeading(position: Cartesian3, direction: Cartesian3): number {
  const toLocal = Transforms.eastNorthUpToFixedFrame(position);
  Matrix4.inverseTransformation(toLocal, toLocal);
  const local = Matrix4.multiplyByPointAsVector(toLocal, direction, new Cartesian3());
  return Math.atan2(local.x, local.y);
}

function measureDirection(
  positions: readonly Cartesian3[],
  timesMs: readonly number[],
  index: number,
): Cartesian3 | null {
  const before = Math.max(index - 1, 0);
  const after = Math.min(index + 1, positions.length - 1);
  const move = Cartesian3.subtract(positions[after]!, positions[before]!, new Cartesian3());
  const up = Cartesian3.normalize(positions[index]!, new Cartesian3());
  const climb = Cartesian3.multiplyByScalar(up, Cartesian3.dot(move, up), up);
  Cartesian3.subtract(move, climb, move);
  const seconds = (timesMs[after]! - timesMs[before]!) / 1000;
  const distance = Cartesian3.magnitude(move);
  if (distance === 0 || distance < MIN_DIRECTION_SPEED * seconds) {
    return null;
  }
  return Cartesian3.normalize(move, move);
}
