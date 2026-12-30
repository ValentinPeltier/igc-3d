/** Where the camera of the preview is, around the point it looks at. East, north, up, in metres and radians. */
export interface Orbit {
  target: readonly [x: number, y: number, z: number];
  heading: number;
  pitch: number;
  range: number;
}

export type Vector = [x: number, y: number, z: number];

/** The camera looks straight down or up at most, never beyond. */
const MAX_PITCH = (85 * Math.PI) / 180;

const limit = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Position and axes of the camera. */
export function placeCamera({ target, heading, pitch, range }: Orbit) {
  const direction: Vector = [
    Math.cos(pitch) * Math.sin(heading),
    Math.cos(pitch) * Math.cos(heading),
    Math.sin(pitch),
  ];
  const up: Vector = [
    -Math.sin(pitch) * Math.sin(heading),
    -Math.sin(pitch) * Math.cos(heading),
    Math.cos(pitch),
  ];
  const right: Vector = [Math.cos(heading), -Math.sin(heading), 0];
  const position = target.map((value, axis) => value - range * direction[axis]!) as Vector;
  return { position, direction, up, right };
}

/** Turns around the target, by angles in radians. */
export function turn(orbit: Orbit, heading: number, pitch: number): Orbit {
  return {
    ...orbit,
    heading: orbit.heading + heading,
    pitch: limit(orbit.pitch + pitch, -MAX_PITCH, MAX_PITCH),
  };
}

/**
 * The view at a share of the way from one to another, slow at both ends. It turns the shortest way, and zooms by
 * the same ratio at each step.
 */
export function moveToward(from: Orbit, to: Orbit, share: number): Orbit {
  const done = limit(share, 0, 1);
  const eased = done * done * (3 - 2 * done);
  const mix = (start: number, end: number) => start + (end - start) * eased;
  const round = Math.atan2(Math.sin(to.heading - from.heading), Math.cos(to.heading - from.heading));
  return {
    target: from.target.map((value, axis) => mix(value, to.target[axis]!)) as Vector,
    heading: from.heading + round * eased,
    pitch: mix(from.pitch, to.pitch),
    range: from.range * (to.range / from.range) ** eased,
  };
}

/** Comes closer (factor under 1) or goes farther, within the limits. */
export function zoom(orbit: Orbit, factor: number, { min, max }: { min: number; max: number }): Orbit {
  return { ...orbit, range: limit(orbit.range * factor, min, max) };
}

/**
 * Moves the view so that what is at the depth of the target follows the pointer, by shares of the height of the
 * view. The target stays within `reach` of where it started.
 */
export function pan(
  orbit: Orbit,
  [shareX, shareY]: readonly [number, number],
  fieldOfView: number,
  start: Orbit['target'],
  reach: number,
): Orbit {
  const { right, up } = placeCamera(orbit);
  const height = 2 * orbit.range * Math.tan(fieldOfView / 2);
  const target = orbit.target.map((value, axis) => {
    const moved = value + height * (shareY * up[axis]! - shareX * right[axis]!);
    return limit(moved, start[axis]! - reach, start[axis]! + reach);
  }) as Vector;
  return { ...orbit, target };
}
