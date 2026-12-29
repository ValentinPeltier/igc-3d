// Points and directions are [x, y, z] arrays: +X forward, +Y up, +Z to the right of the pilot.

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, factor) => [a[0] * factor, a[1] * factor, a[2] * factor];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mix = (a, b, ratio) => add(scale(a, 1 - ratio), scale(b, ratio));
export const length = (a) => Math.hypot(a[0], a[1], a[2]);
export const distance = (a, b) => length(subtract(a, b));
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const normalize = (a) => {
  const size = length(a);
  return size > 0 ? scale(a, 1 / size) : [0, 1, 0];
};
/** The part of a direction that is perpendicular to a unit direction, with a length of 1. */
export const perpendicular = (a, unit) => normalize(subtract(a, scale(unit, dot(a, unit))));
export const average = (points) => scale(points.reduce(add), 1 / points.length);
export const onSide = ([x, y, z], side) => [x, y, z * side];
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
/** Goes smoothly from 0 at `from` to 1 at `to`. */
export const smoothStep = (from, to, value) => {
  const ratio = clamp((value - from) / (to - from), 0, 1);
  return ratio * ratio * (3 - 2 * ratio);
};

/** Smooth curve through all the points (Catmull-Rom), with `steps` parts between two points. */
export function curveThrough(points, steps) {
  const at = (index) => points[clamp(index, 0, points.length - 1)];
  const curve = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      curve.push(
        [0, 1, 2].map(
          (axis) =>
            0.5 *
            (2 * b[axis] +
              (c[axis] - a[axis]) * t +
              (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t ** 2 +
              (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3),
        ),
      );
    }
  }
  return [...curve, points.at(-1)];
}
